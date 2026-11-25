"""Order Service module."""

from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_status import OrderStatus
from app.schemas.order.order_schemas import OrderCreateRequest
from app.services.order_item.order_item_service import OrderItemService


class OrderService:
    """Order service for managing order operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the order service."""
        self.db = db

    def get_by_id(self, order_id: str) -> Order | None:
        """Retrieve order by ID."""
        return self.db.query(Order).filter(Order.id == order_id).first()

    def get_all(self) -> list[Order]:
        """Retrieve all orders."""
        return self.db.query(Order).all()

    def get_by_user_id(self, user_id: str) -> list[Order]:
        """Retrieve orders by user ID."""
        return self.db.query(Order).filter(Order.user_id == user_id).all()

    def create(self, data: OrderCreateRequest) -> Order:
        """Create a new order."""
        order = Order(
            user_id=data.user_id,
            restaurant_id=data.restaurant_id,
            total_amount=data.total_amount,
            status=OrderStatus.PENDING,
            delivery_address=data.delivery_address,
            notes=data.notes,
        )
        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)
        return order

    def update_status(self, order_id: str, status: OrderStatus) -> Order | None:
        """Update order status."""
        order = self.get_by_id(order_id)
        if not order:
            return None
        order.status = status
        self.db.commit()
        self.db.refresh(order)
        return order

    def delete(self, order_id: str) -> bool:
        """Delete an order by ID."""
        order = self.get_by_id(order_id)
        if not order:
            return False
        self.db.delete(order)
        self.db.commit()
        return True


def get_order_service(db: Session) -> OrderService:
    """Dependency to get OrderService instance."""
    return OrderService(db)


def get_order_item_service(db: Session) -> OrderItemService:
    """Dependency to get OrderItemService instance."""
    return OrderItemService(db)
