"""Database CRUD operations for Menu Item service."""

from sqlalchemy.orm import Session

from app.models.menu_item import MenuItem
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_update_request import MenuItemUpdateRequest


class MenuItemService:
    """Service for menu item CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the menu item service."""
        self.db = db

    def get_by_id(self, item_id: str) -> MenuItem | None:
        """Retrieve menu item by ID."""
        return self.db.query(MenuItem).filter(MenuItem.id == item_id).first()

    def get_all(
        self, category_id: str | None = None, state: MenuItemState | None = None
    ) -> list[MenuItem]:
        """Retrieve all menu items, optionally filtered by category and state."""
        query = self.db.query(MenuItem)
        if category_id:
            query = query.filter(MenuItem.category_id == category_id)
        if state:
            query = query.filter(MenuItem.state == state)
        return query.all()

    def create(self, data: MenuItemCreateRequest) -> MenuItem:
        """Create a new menu item."""
        item = MenuItem(
            name=data.name,
            description=data.description,
            sell_price=data.sell_price,
            cost_price=data.cost_price,
            category_id=data.category_id,
            preparation_time=data.preparation_time,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        return item

    def update(self, item_id: str, data: MenuItemUpdateRequest) -> MenuItem | None:
        """Update a menu item."""
        item = self.get_by_id(item_id)
        if not item:
            return None
        if data.name is not None:
            item.name = data.name
        if data.description is not None:
            item.description = data.description
        if data.sell_price is not None:
            item.sell_price = float(data.sell_price)
        if data.cost_price is not None:
            item.cost_price = float(data.cost_price)
        if data.category_id is not None:
            item.category_id = data.category_id
        if data.preparation_time is not None:
            item.preparation_time = data.preparation_time
        if data.state is not None:
            item.state = MenuItemState(data.state)
        self.db.commit()
        self.db.refresh(item)
        return item

    def delete(self, item_id: str) -> bool:
        """Delete a menu item."""
        item = self.get_by_id(item_id)
        if not item:
            return False
        self.db.delete(item)
        self.db.commit()
        return True


def get_menu_item_service(db: Session) -> MenuItemService:
    """Dependency to get MenuItemService instance."""
    return MenuItemService(db)
