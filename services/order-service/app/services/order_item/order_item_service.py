"""OrderItemService definition."""

from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.schemas.order_item.order_item_update_request import OrderItemUpdateRequest


class OrderItemService:
    """Order item service for managing order item operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the order item service."""
        self.db = db

    def get_by_id(self, item_id: str) -> OrderItem | None:
        """Retrieve order item by ID."""
        return self.db.query(OrderItem).filter(OrderItem.id == item_id).first()

    def get_all(self) -> list[OrderItem]:
        """Retrieve all order items."""
        return self.db.query(OrderItem).all()

    def get_by_order_id(self, order_id: str) -> list[OrderItem]:
        """Retrieve order items by order ID."""
        return self.db.query(OrderItem).filter(OrderItem.order_id == order_id).all()

    def create(self, data: OrderItemCreateRequest, order_id: str) -> OrderItem:
        """Create a new order item."""
        # Verify order exists
        order = self.db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise ValueError("Order not found")

        total_price = data.unit_price * data.quantity
        item = OrderItem(
            order_id=order_id,
            menu_item_id=data.menu_item_id,
            quantity=data.quantity,
            unit_price=data.unit_price,
            total_price=total_price,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        return item

    def update(self, item_id: str, data: OrderItemUpdateRequest) -> OrderItem | None:
        """Update an order item."""
        item = self.get_by_id(item_id)
        if not item:
            return None
        if data.menu_item_id is not None:
            item.menu_item_id = data.menu_item_id
        if data.quantity is not None:
            item.quantity = data.quantity
        if data.unit_price is not None:
            item.unit_price = data.unit_price
        item.total_price = item.unit_price * item.quantity
        self.db.commit()
        self.db.refresh(item)
        return item

    def delete(self, item_id: str) -> bool:
        """Delete an order item by ID."""
        item = self.get_by_id(item_id)
        if not item:
            return False
        self.db.delete(item)
        self.db.commit()
        return True
