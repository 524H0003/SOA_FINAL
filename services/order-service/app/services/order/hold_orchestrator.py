"""HoldOrchestrator coordinating Inventory & Promotion hold reservation and compensation."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.clients.inventory_client import InventoryClient
from app.clients.promotion_client import PromotionClient
from app.clients.restaurant_client import RestaurantClient
from app.core.config import settings
from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.quote import Quote
from app.services.order.order_serializer import OrderSerializer


class HoldOrchestrator:
    """Shared reservation and compensation release helper for QuoteService and OrderService."""

    def __init__(
        self,
        db: Session,
        *,
        restaurant_client: RestaurantClient,
        inventory_client: InventoryClient,
        promotion_client: PromotionClient,
    ) -> None:
        """Initialize HoldOrchestrator with DB and peer REST clients."""
        self.db = db
        self.restaurant_client = restaurant_client
        self.inventory_client = inventory_client
        self.promotion_client = promotion_client

    async def reserve_and_price(
        self,
        *,
        order: Order,
        next_version: int,
        hold_items: list[dict[str, object]],
        subtotal: Decimal,
        voucher_code: str | None,
        idempotency_key: str | None,
        request_id: str | None,
    ) -> tuple[Decimal, Decimal, Decimal, dict[str, object], datetime]:
        """Reserve inventory & optional voucher atomically, releasing stock hold on error."""
        tax_rate = await self.restaurant_client.get_branch_tax_rate(
            order.branch_id,
            request_id=request_id,
        )
        inv_key = f"{idempotency_key}:inv" if idempotency_key else None
        stock_hold = await self.inventory_client.create_hold(
            branch_id=order.branch_id,
            order_id=order.id,
            quote_version=next_version,
            items=hold_items,
            idempotency_key=inv_key,
            request_id=request_id,
        )
        discount = Decimal("0.00")
        voucher_hold_ids: list[str] = []
        if voucher_code:
            try:
                promo_subtotal = subtotal
                if order.session_id:
                    siblings = (
                        self.db.query(Order)
                        .filter(
                            Order.session_id == order.session_id,
                            Order.id != order.id,
                            Order.payment_succeeded.is_(False),
                        )
                        .all()
                    )
                    for sib in siblings:
                        if str(sib.status) != "CANCELLED":
                            promo_subtotal += Decimal(str(sib.subtotal_amount or 0))
                promo_key = f"{idempotency_key}:promo" if idempotency_key else None
                voucher_hold = await self.promotion_client.reserve_voucher(
                    voucher_code=voucher_code,
                    order_id=order.id,
                    quote_version=next_version,
                    branch_id=order.branch_id,
                    subtotal=promo_subtotal,
                    user_id=order.user_id,
                    idempotency_key=promo_key,
                    request_id=request_id,
                )
                discount = OrderSerializer.quantize_money(voucher_hold.discount_amount)
                voucher_hold_ids.append(voucher_hold.hold_id)
            except HTTPException:
                await self.release_stock_hold(
                    stock_hold.hold_id, order.id, "voucher_failed", request_id
                )
                raise

        taxable = max(Decimal("0.00"), subtotal - discount)
        tax_amount = OrderSerializer.quantize_money(taxable * tax_rate)
        total = OrderSerializer.quantize_money(taxable + tax_amount)
        expires_at = stock_hold.expires_at or (
            datetime.now(UTC) + timedelta(minutes=settings.QUOTE_TTL_MINUTES)
        )
        hold_refs: dict[str, object] = {
            "stock_hold_ids": [stock_hold.hold_id],
            "voucher_hold_ids": voucher_hold_ids,
            "voucher_code": voucher_code,
        }
        return discount, tax_amount, total, hold_refs, expires_at

    async def release_stock_hold(
        self,
        hold_id: str,
        order_id: str,
        reason: str,
        request_id: str | None,
    ) -> bool:
        """Release one stock hold; return True if compensation outbox event was queued."""
        try:
            await self.inventory_client.release_hold(
                hold_id,
                order_id=order_id,
                reason=reason,
                request_id=request_id,
            )
            return False
        except HTTPException:
            self.db.add(
                EventOutbox(
                    aggregate_type="Order",
                    aggregate_id=order_id,
                    event_type="CompensationReleaseRequested",
                    producer="order-service",
                    payload={"order_id": order_id, "stock_hold_id": hold_id},
                )
            )
            return True

    async def release_voucher_hold(
        self,
        voucher_hold_id: str,
        order_id: str,
        request_id: str | None,
    ) -> bool:
        """Release one voucher hold; return True if compensation outbox event was queued."""
        try:
            await self.promotion_client.release_voucher(
                voucher_hold_id,
                order_id=order_id,
                request_id=request_id,
            )
            return False
        except HTTPException:
            self.db.add(
                EventOutbox(
                    aggregate_type="Order",
                    aggregate_id=order_id,
                    event_type="CompensationReleaseRequested",
                    producer="order-service",
                    payload={"order_id": order_id, "voucher_hold_id": voucher_hold_id},
                )
            )
            return True

    async def release_quotes_holds(
        self,
        quotes: list[Quote],
        *,
        order_id: str,
        reason: str,
        request_id: str | None,
    ) -> bool:
        """Release all stock and voucher holds attached to a list of quotes."""
        compensation_pending = False
        for quote in quotes:
            refs = quote.hold_references
            raw_stock = refs.get("stock_hold_ids")
            if isinstance(raw_stock, list):
                for hid in raw_stock:
                    if isinstance(hid, str) and hid:
                        queued = await self.release_stock_hold(hid, order_id, reason, request_id)
                        compensation_pending = compensation_pending or queued
            raw_vouchers = refs.get("voucher_hold_ids")
            if isinstance(raw_vouchers, list):
                for vid in raw_vouchers:
                    if isinstance(vid, str) and vid:
                        queued = await self.release_voucher_hold(vid, order_id, request_id)
                        compensation_pending = compensation_pending or queued
        return compensation_pending
