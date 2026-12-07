"""QuoteService implementing UC-013 checkout quote lock and UC-014 safe requote."""

from datetime import datetime
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.inventory_client import InventoryClient
from app.clients.payment_client import PaymentClient
from app.clients.promotion_client import PromotionClient
from app.clients.restaurant_client import RestaurantClient
from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status import OrderStatus
from app.models.quote import Quote
from app.models.quote_status import QuoteStatus
from app.schemas.order.order_quote_request import OrderQuoteRequest
from app.schemas.order.order_requote_request import OrderRequoteRequest
from app.schemas.order.order_response import OrderResponse
from app.schemas.order.order_update_request import OrderUpdateRequest
from app.services.order.hold_orchestrator import HoldOrchestrator
from app.services.order.order_serializer import OrderSerializer
from app.services.order.quote_validator import QuoteValidator


class QuoteService:
    """Orchestrates Restaurant price validation, Inventory holds, and Promotion holds."""

    def __init__(
        self,
        db: Session,
        *,
        restaurant_client: RestaurantClient | None = None,
        inventory_client: InventoryClient | None = None,
        payment_client: PaymentClient | None = None,
        promotion_client: PromotionClient | None = None,
    ) -> None:
        """Initialize QuoteService with DB and peer REST clients."""
        self.db = db
        self.restaurant_client = restaurant_client or RestaurantClient()
        self.payment_client = payment_client or PaymentClient()
        self.validator = QuoteValidator(self.restaurant_client)
        self.orchestrator = HoldOrchestrator(
            db,
            restaurant_client=self.restaurant_client,
            inventory_client=inventory_client or InventoryClient(),
            promotion_client=promotion_client or PromotionClient(),
        )

    def _get_order(self, order_id: str) -> Order:
        """Load a non-deleted order or raise 404."""
        order = (
            self.db.query(Order).filter(Order.id == order_id, Order.is_deleted.is_(False)).first()
        )
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        return order

    def _save_new_quote(
        self,
        *,
        order: Order,
        version: int,
        subtotal: Decimal,
        discount: Decimal,
        tax_amount: Decimal,
        total: Decimal,
        hold_refs: dict[str, object],
        expires_at: datetime,
    ) -> Quote:
        """Supersede active quotes, save new Quote, update Order, and record outbox."""
        prior_quotes = (
            self.db.query(Quote)
            .filter(Quote.order_id == order.id, Quote.status == QuoteStatus.DRAFT)
            .all()
        )
        for prior in prior_quotes:
            prior.status = QuoteStatus.INVALIDATED

        quote = Quote(
            order_id=order.id,
            version=version,
            subtotal=subtotal,
            discount_amount=discount,
            tax_amount=tax_amount,
            total_amount=total,
            hold_references=hold_refs,
            expires_at=expires_at,
            status=QuoteStatus.DRAFT,
            is_deleted=False,
        )
        self.db.add(quote)
        order.subtotal_amount = subtotal
        order.discount_amount = discount
        order.tax_amount = tax_amount
        order.total_amount = total
        order.quote_version = version
        order.status = OrderStatus.INVENTORY_RESERVED

        self.db.add(
            EventOutbox(
                aggregate_type="Order",
                aggregate_id=order.id,
                event_type="OrderQuoteLocked",
                producer="order-service",
                payload={
                    "order_id": order.id,
                    "session_id": order.session_id,
                    "branch_id": order.branch_id,
                    "quote_version": version,
                    "total_amount": str(total),
                },
            )
        )
        return quote

    async def finalize_quote(
        self,
        data: OrderQuoteRequest,
        *,
        idempotency_key: str | None = None,
        request_id: str | None = None,
    ) -> OrderResponse:
        """Validate current prices, reserve BOM stock & voucher, and save versioned Quote."""
        order = self._get_order(data.order_id)
        print(
            f"[DEBUG] finalize_quote: order_id={data.order_id}, order_status={order.status}, quote_version={order.quote_version}"
        )
        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "ORDER_NOT_QUOTABLE",
                    "message": f"Order in status {order.status} cannot be quoted; use requote",
                },
            )
        items = (
            self.db.query(OrderItem)
            .filter(OrderItem.order_id == order.id, OrderItem.is_deleted.is_(False))
            .all()
        )
        if not items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "EMPTY_ORDER", "message": "Cannot quote an empty order"},
            )

        subtotal, hold_items = await self.validator.validate_cart_items(
            items,
            request_id=request_id,
        )
        print(f"[DEBUG] finalize_quote: subtotal={subtotal}, hold_items={hold_items}")
        next_version = order.quote_version + 1
        try:
            (
                discount,
                tax_amount,
                total,
                hold_refs,
                expires_at,
            ) = await self.orchestrator.reserve_and_price(
                order=order,
                next_version=next_version,
                hold_items=hold_items,
                subtotal=subtotal,
                voucher_code=data.voucher_code,
                idempotency_key=idempotency_key,
                request_id=request_id,
            )
        except HTTPException as e:
            print(f"[DEBUG] finalize_quote: reserve_and_price failed: {e.detail}")
            raise
        print(
            f"[DEBUG] finalize_quote: reserve_and_price succeeded: discount={discount}, tax={tax_amount}, total={total}"
        )
        self._save_new_quote(
            order=order,
            version=next_version,
            subtotal=subtotal,
            discount=discount,
            tax_amount=tax_amount,
            total=total,
            hold_refs=hold_refs,
            expires_at=expires_at,
        )
        self.db.commit()
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)

    async def requote_order(
        self,
        order_id: str,
        data: OrderRequoteRequest,
        *,
        idempotency_key: str | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> OrderResponse:
        """Edit unlocked order: reserve new holds FIRST, commit new quote, then release old."""
        order = self._get_order(order_id)
        prev_status = order.status
        allowed_requote = {
            OrderStatus.PENDING,
            OrderStatus.INVENTORY_RESERVED,
            OrderStatus.CONFIRMED,
            OrderStatus.SERVED,
            OrderStatus.COMPLETED,
        }
        if order.payment_succeeded or order.status not in allowed_requote:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "ORDER_LOCKED", "message": "Order is locked and cannot be edited"},
            )
        # Check for blocking payments (UC-014)
        if await self.payment_client.has_blocking_payment(
            order_id,
            cookies=cookies,
            request_id=request_id,
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "ORDER_LOCKED",
                    "message": "Order has blocking payment and cannot be edited",
                },
            )
        if (
            data.expected_quote_version is not None
            and order.quote_version != data.expected_quote_version
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "QUOTE_VERSION_CONFLICT",
                    "message": "Quote version changed; please reload order",
                },
            )
        _ = cookies

        old_quote = (
            self.db.query(Quote)
            .filter(Quote.order_id == order.id, Quote.status == QuoteStatus.DRAFT)
            .order_by(Quote.version.desc())
            .first()
        )
        resolved, subtotal, hold_items = await self.validator.validate_replacement_items(
            data.items,
            request_id=request_id,
        )
        next_version = order.quote_version + 1
        (
            discount,
            tax_amount,
            total,
            hold_refs,
            expires_at,
        ) = await self.orchestrator.reserve_and_price(
            order=order,
            next_version=next_version,
            hold_items=hold_items,
            subtotal=subtotal,
            voucher_code=data.voucher_code,
            idempotency_key=idempotency_key,
            request_id=request_id,
        )

        old_items = (
            self.db.query(OrderItem)
            .filter(OrderItem.order_id == order.id, OrderItem.is_deleted.is_(False))
            .all()
        )
        for old_item in old_items:
            old_item.is_deleted = True
        for mid, mname, station, mod_name, factor, qty, price, note in resolved:
            self.db.add(
                OrderItem(
                    order_id=order.id,
                    menu_item_id=mid,
                    menu_item_name=mname,
                    station=station,
                    modifier_name=mod_name,
                    quantity_factor=factor,
                    quantity=qty,
                    unit_price=price,
                    item_note=note,
                    is_ready=False,
                    status="PENDING",
                    is_deleted=False,
                )
            )
        self._save_new_quote(
            order=order,
            version=next_version,
            subtotal=subtotal,
            discount=discount,
            tax_amount=tax_amount,
            total=total,
            hold_refs=hold_refs,
            expires_at=expires_at,
        )
        if prev_status in {
            OrderStatus.CONFIRMED,
            OrderStatus.SERVED,
            OrderStatus.COMPLETED,
        }:
            order.status = prev_status
        self.db.commit()
        if old_quote is not None:
            await self.orchestrator.release_quotes_holds(
                [old_quote],
                order_id=order.id,
                reason="order_requoted",
                request_id=request_id,
            )
            self.db.commit()
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)

    async def update_unlocked_order(
        self,
        order_id: str,
        data: OrderUpdateRequest,
        *,
        idempotency_key: str | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> OrderResponse:
        """Update priority or trigger safe requote on an unlocked order (UC-014)."""
        order = self._get_order(order_id)
        allowed_requote = {
            OrderStatus.PENDING,
            OrderStatus.INVENTORY_RESERVED,
            OrderStatus.CONFIRMED,
            OrderStatus.SERVED,
            OrderStatus.COMPLETED,
        }
        if order.payment_succeeded or order.status not in allowed_requote:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "ORDER_LOCKED", "message": "Order is locked and cannot be edited"},
            )
        if data.priority is not None:
            order.priority = data.priority
            self.db.commit()
        if data.items is not None:
            return await self.requote_order(
                order_id,
                OrderRequoteRequest(
                    items=data.items,
                    voucher_code=data.voucher_code,
                    expected_quote_version=data.expected_quote_version,
                ),
                idempotency_key=idempotency_key,
                cookies=cookies,
                request_id=request_id,
            )
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)
