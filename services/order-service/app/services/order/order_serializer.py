"""OrderSerializer helper for subtotal calculation, menu pricing, and DTO serialization."""

from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.menu_item_detail import MenuItemDetail
from app.models.kitchen_station import KitchenStation
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.quote import Quote
from app.models.quote_status import QuoteStatus
from app.schemas.order.order_response import OrderResponse
from app.schemas.order.quote_response import QuoteResponse
from app.schemas.order_item.order_item_response import OrderItemResponse


class OrderSerializer:
    """Shared pricing, subtotal recalculation, and OrderResponse builder."""

    @staticmethod
    def quantize_money(amount: Decimal) -> Decimal:
        """Round monetary amounts consistently to 2 decimal places."""
        return amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    @staticmethod
    def resolve_item_pricing(
        menu_item: MenuItemDetail,
        modifier_name: str | None,
    ) -> tuple[Decimal, Decimal, KitchenStation]:
        """Validate availability and resolve (unit_price, quantity_factor, station)."""
        if not menu_item.is_available or menu_item.state.upper() != "AVAILABLE":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "ITEM_UNAVAILABLE",
                    "message": f"Menu item '{menu_item.name}' is currently unavailable",
                },
            )
        unit_price = menu_item.price
        quantity_factor = Decimal("1.00")
        if modifier_name:
            matched = next(
                (m for m in menu_item.modifiers if m.is_active and m.name == modifier_name),
                None,
            )
            if matched is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "MODIFIER_NOT_FOUND",
                        "message": f"Modifier '{modifier_name}' is not available for this dish",
                    },
                )
            unit_price = unit_price + matched.price_delta
            quantity_factor = matched.quantity_factor
        try:
            station = KitchenStation(menu_item.station.upper())
        except ValueError:
            station = KitchenStation.HOT_POT
        return OrderSerializer.quantize_money(unit_price), quantity_factor, station

    @staticmethod
    def recalculate_subtotal(db: Session, order: Order) -> Decimal:
        """Recompute order subtotal and provisional total from non-deleted items."""
        db.flush()
        items = (
            db.query(OrderItem)
            .filter(OrderItem.order_id == order.id, OrderItem.is_deleted.is_(False))
            .all()
        )
        subtotal = sum(
            (item.unit_price * Decimal(item.quantity) for item in items),
            Decimal("0.00"),
        )
        order.subtotal_amount = OrderSerializer.quantize_money(subtotal)
        order.total_amount = OrderSerializer.quantize_money(
            max(Decimal("0.00"), order.subtotal_amount - order.discount_amount + order.tax_amount)
        )
        return order.subtotal_amount

    @staticmethod
    def serialize(
        db: Session,
        order: Order,
        *,
        station_filter: KitchenStation | None = None,
        compensation_pending: bool = False,
    ) -> OrderResponse:
        """Serialize Order with non-deleted items and latest ACTIVE/LOCKED quote."""
        item_query = db.query(OrderItem).filter(
            OrderItem.order_id == order.id,
            OrderItem.is_deleted.is_(False),
        )
        if station_filter is not None:
            item_query = item_query.filter(OrderItem.station == station_filter)
        items = item_query.order_by(OrderItem.created_at.asc(), OrderItem.id.asc()).all()

        quote = (
            db.query(Quote)
            .filter(
                Quote.order_id == order.id,
                Quote.is_deleted.is_(False),
                Quote.status.in_([QuoteStatus.ACTIVE, QuoteStatus.LOCKED]),
            )
            .order_by(Quote.version.desc())
            .first()
        )
        return OrderResponse(
            id=order.id,
            user_id=order.user_id,
            session_id=order.session_id,
            branch_id=order.branch_id,
            table_id=order.table_id,
            round_number=order.round_number,
            status=order.status,
            priority=order.priority,
            subtotal_amount=order.subtotal_amount,
            discount_amount=order.discount_amount,
            tax_amount=order.tax_amount,
            total_amount=order.total_amount,
            quote_version=order.quote_version,
            payment_succeeded=order.payment_succeeded,
            stock_consumed=order.stock_consumed,
            compensation_pending=compensation_pending,
            items=[OrderItemResponse.model_validate(i) for i in items],
            active_quote=QuoteResponse.model_validate(quote) if quote is not None else None,
            created_at=order.created_at,
            updated_at=order.updated_at,
        )
