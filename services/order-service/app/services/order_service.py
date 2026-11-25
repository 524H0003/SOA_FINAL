"""Order service providing business logic for order operations."""

from sqlalchemy.orm import Session

from app.models.order import Order, OrderStatus
from app.models.order_item import OrderItem
from app.schemas.order_schemas import (
    OrderCreateRequest,
    OrderItemCreateRequest,
    OrderItemUpdateRequest,
)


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


def get_order_item_service(db: Session) -> OrderItemService:
    """Dependency to get OrderItemService instance."""
    return OrderItemService(db)
