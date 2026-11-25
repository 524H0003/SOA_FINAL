"""TestCategoryService definition."""

import pytest
from sqlalchemy.orm import Session

from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.services.category.category_service import CategoryService
from app.services.restaurant.restaurant_service import RestaurantService

pytestmark = pytest.mark.unit


class TestCategoryService:
    """Tests for CategoryService."""

    def test_create_category(self, db_session: Session) -> None:
        """Test creating a category."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        service = CategoryService(db_session)
        data = CategoryCreateRequest(
            name="Appetizers",
            description="Starters",
            restaurant_id=restaurant.id,
        )
        category = service.create(data)

        assert category.id is not None
        assert category.name == "Appetizers"
        assert category.restaurant_id == restaurant.id
