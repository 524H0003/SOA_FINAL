"""Database CRUD operations for Restaurant & Menu service."""

from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.restaurant import Restaurant
from app.models.menu_item import MenuItem
from app.schemas.restaurant_schemas import RestaurantCreateRequest, MenuItemCreateRequest

class RestaurantService:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, restaurant_id: str) -> Optional[Restaurant]:
        """Retrieve restaurant by ID."""
        return self.db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()

    def get_all(self) -> List[Restaurant]:
        """Retrieve all restaurants."""
        return self.db.query(Restaurant).all()

    def create(self, data: RestaurantCreateRequest) -> Restaurant:
        """Create a new restaurant."""
        restaurant = Restaurant(
            name=data.name,
            address=data.address,
            phone=data.phone,
        )
        self.db.add(restaurant)
        self.db.commit()
        self.db.refresh(restaurant)
        return restaurant

def get_restaurant_service(db: Session) -> RestaurantService:
    """Dependency to get RestaurantService instance."""
    return RestaurantService(db)


class MenuItemService:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, item_id: str) -> Optional[MenuItem]:
        """Retrieve menu item by ID."""
        return self.db.query(MenuItem).filter(MenuItem.id == item_id).first()

    def get_all(self) -> List[MenuItem]:
        """Retrieve all menu items."""
        return self.db.query(MenuItem).all()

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

def get_menu_item_service(db: Session) -> MenuItemService:
    """Dependency to get MenuItemService instance."""
    return MenuItemService(db)