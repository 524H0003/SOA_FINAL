"""Database CRUD operations for Order service."""

from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.order import Order, OrderStatus
from app.models.order_item import OrderItem
from app.schemas.order_schemas import OrderCreateRequest, OrderItemCreateRequest

class OrderService:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, order_id: str) -> Optional[Order]:
        """Retrieve order by ID."""
        return self.db.query(Order).filter(Order.id == order_id).first()

    def get_all(self) -> List[Order]:
        """Retrieve all orders."""
        return self.db.query(Order).all()

    def get_by_user_id(self, user_id: str) -> List[Order]:
        """Retrieve orders by user ID."""
        return self.db.query(Order).filter(Order.user_id == user_id).all()

    def create(self, data: OrderCreateRequest) -> Order:
        """Create a new order."""
        order = Order(
            user_id=data.user_id,
            restaurant_id=data.restaurant_id,
            total_amount=data.total_amount,
            delivery_address=data.delivery_address,
            notes=data.notes,
        )
        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)
        return order

    def update_status(self, order_id: str, status: OrderStatus) -> Optional[Order]:
        """Update order status."""
        order = self.get_by_id(order_id)
        if order:
            order.status = status
            self.db.commit()
            self.db.refresh(order)
        return order

def get_order_service(db: Session) -> OrderService:
    """Dependency to get OrderService instance."""
    return OrderService(db)


class OrderItemService:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, item_id: str) -> Optional[OrderItem]:
        """Retrieve order item by ID."""
        return self.db.query(OrderItem).filter(OrderItem.id == item_id).first()

    def get_by_order_id(self, order_id: str) -> List[OrderItem]:
        """Retrieve order items by order ID."""
        return self.db.query(OrderItem).filter(OrderItem.order_id == order_id).all()

    def create(self, data: OrderItemCreateRequest, order_id: str) -> OrderItem:
        """Create a new order item."""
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

def get_order_item_service(db: Session) -> OrderItemService:
    """Dependency to get OrderItemService instance."""
    return OrderItemService(db)