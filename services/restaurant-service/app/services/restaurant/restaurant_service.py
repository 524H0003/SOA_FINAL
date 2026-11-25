"""Database CRUD operations for Restaurant service."""

from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_update_request import RestaurantUpdateRequest


class RestaurantService:
    """Service for restaurant CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the restaurant service."""
        self.db = db

    def get_by_id(self, restaurant_id: str) -> Restaurant | None:
        """Retrieve restaurant by ID."""
        return self.db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()

    def get_all(self) -> list[Restaurant]:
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

    def update(self, restaurant_id: str, data: RestaurantUpdateRequest) -> Restaurant | None:
        """Update a restaurant."""
        restaurant = self.get_by_id(restaurant_id)
        if not restaurant:
            return None
        if data.name is not None:
            restaurant.name = data.name
        if data.address is not None:
            restaurant.address = data.address
        if data.phone is not None:
            restaurant.phone = data.phone
        self.db.commit()
        self.db.refresh(restaurant)
        return restaurant

    def delete(self, restaurant_id: str) -> bool:
        """Delete a restaurant."""
        restaurant = self.get_by_id(restaurant_id)
        if not restaurant:
            return False
        self.db.delete(restaurant)
        self.db.commit()
        return True


def get_restaurant_service(db: Session) -> RestaurantService:
    """Dependency to get RestaurantService instance."""
    return RestaurantService(db)
