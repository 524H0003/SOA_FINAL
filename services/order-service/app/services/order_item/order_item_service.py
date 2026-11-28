"""OrderItemService implementing UC-013 multi-round cart item add/update/delete."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.clients.table_session_summary import TableSessionSummary
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status import OrderStatus
from app.schemas.order.order_response import OrderResponse
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.schemas.order_item.order_item_update_request import OrderItemUpdateRequest
from app.services.order.order_serializer import OrderSerializer


class OrderItemService:
    """Manages provisional cart line items prior to quote locking (UC-013)."""

    def __init__(
        self,
        db: Session,
        restaurant_client: RestaurantClient | None = None,
    ) -> None:
        """Initialize OrderItemService with DB session and RestaurantClient."""
        self.db = db
        self.restaurant_client = restaurant_client or RestaurantClient()

    def get_item_and_order(self, item_id: str) -> tuple[OrderItem, Order]:
        """Load a non-deleted OrderItem and its parent Order or raise 404."""
        item = (
            self.db.query(OrderItem)
            .filter(OrderItem.id == item_id, OrderItem.is_deleted.is_(False))
            .first()
        )
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_ITEM_NOT_FOUND", "message": "Order item not found"},
            )
        order = (
            self.db.query(Order)
            .filter(Order.id == item.order_id, Order.is_deleted.is_(False))
            .first()
        )
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Parent order not found"},
            )
        return item, order

    def _resolve_or_create_order(
        self,
        data: OrderItemCreateRequest,
        *,
        user_id: str | None,
        qr_session: TableSessionSummary | None,
    ) -> Order:
        """Find target PENDING order or open a new round for the table session."""
        if data.order_id:
            order = (
                self.db.query(Order)
                .filter(Order.id == data.order_id, Order.is_deleted.is_(False))
                .first()
            )
            if order is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
                )
            if order.status != OrderStatus.PENDING:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "ORDER_LOCKED",
                        "message": "Order is already quoted or locked; use requote instead",
                    },
                )
            return order

        session_id = qr_session.id if qr_session is not None else data.session_id
        branch_id = qr_session.branch_id if qr_session is not None else data.branch_id
        table_id = qr_session.table_id if qr_session is not None else data.table_id
        if not branch_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "BRANCH_OR_SESSION_REQUIRED",
                    "message": "Provide a valid table session QR token or branch_id",
                },
            )

        if session_id and not data.new_round:
            existing_pending = (
                self.db.query(Order)
                .filter(
                    Order.session_id == session_id,
                    Order.status == OrderStatus.PENDING,
                    Order.is_deleted.is_(False),
                )
                .order_by(Order.round_number.desc())
                .first()
            )
            if existing_pending is not None:
                return existing_pending

        next_round = 1
        if session_id:
            latest = (
                self.db.query(Order)
                .filter(Order.session_id == session_id, Order.is_deleted.is_(False))
                .order_by(Order.round_number.desc())
                .first()
            )
            if latest is not None:
                next_round = latest.round_number + 1

        order = Order(
            user_id=user_id,
            session_id=session_id,
            branch_id=branch_id,
            table_id=table_id,
            round_number=next_round,
            status=OrderStatus.PENDING,
            is_deleted=False,
        )
        self.db.add(order)
        self.db.flush()
        return order

    async def add_item(
        self,
        data: OrderItemCreateRequest,
        *,
        user_id: str | None,
        qr_session: TableSessionSummary | None,
        request_id: str | None = None,
    ) -> OrderResponse:
        """Validate menu item with Restaurant Service, add line, and recalculate subtotal."""
        order = self._resolve_or_create_order(data, user_id=user_id, qr_session=qr_session)
        menu_item = await self.restaurant_client.get_menu_item(
            data.menu_item_id,
            request_id=request_id,
        )
        unit_price, factor, station = OrderSerializer.resolve_item_pricing(
            menu_item,
            data.modifier_name,
        )
        item = OrderItem(
            order_id=order.id,
            menu_item_id=menu_item.id,
            menu_item_name=menu_item.name,
            station=station,
            modifier_name=data.modifier_name,
            quantity_factor=factor,
            quantity=data.quantity,
            unit_price=unit_price,
            item_note=data.item_note,
            is_ready=False,
            status="PENDING",
            is_deleted=False,
        )
        self.db.add(item)
        self.db.flush()
        OrderSerializer.recalculate_subtotal(self.db, order)
        self.db.commit()
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)

    async def update_item(
        self,
        item_id: str,
        data: OrderItemUpdateRequest,
        *,
        request_id: str | None = None,
    ) -> OrderResponse:
        """Update item quantity/modifier/note or delete when quantity == 0 (UC-013 AF 1a)."""
        item, order = self.get_item_and_order(item_id)
        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "ORDER_LOCKED", "message": "Cannot modify items on a locked order"},
            )
        if data.quantity == 0:
            item.is_deleted = True
        else:
            menu_item = await self.restaurant_client.get_menu_item(
                item.menu_item_id,
                request_id=request_id,
            )
            mod_name = (
                data.modifier_name
                if "modifier_name" in data.model_fields_set
                else item.modifier_name
            )
            unit_price, factor, station = OrderSerializer.resolve_item_pricing(menu_item, mod_name)
            item.unit_price = unit_price
            item.quantity_factor = factor
            item.station = station
            item.modifier_name = mod_name
            if data.quantity is not None:
                item.quantity = data.quantity
            if data.item_note is not None:
                item.item_note = data.item_note

        OrderSerializer.recalculate_subtotal(self.db, order)
        self.db.commit()
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)

    def remove_item(self, item_id: str) -> OrderResponse:
        """Soft-delete an order item from an unlocked PENDING order and recompute subtotal."""
        item, order = self.get_item_and_order(item_id)
        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "ORDER_LOCKED", "message": "Cannot remove items on a locked order"},
            )
        item.is_deleted = True
        OrderSerializer.recalculate_subtotal(self.db, order)
        self.db.commit()
        self.db.refresh(order)
        return OrderSerializer.serialize(self.db, order)
