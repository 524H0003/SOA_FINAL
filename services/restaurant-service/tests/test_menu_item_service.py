"""TestMenuItemService definition."""

from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.models.menu_item_state import MenuItemState
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_update_request import MenuItemUpdateRequest
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.services.category.category_service import CategoryService
from app.services.menu_item.menu_item_service import MenuItemService
from app.services.restaurant.restaurant_service import RestaurantService

pytestmark = pytest.mark.unit


class TestMenuItemService:
    """Tests for MenuItemService."""

    def test_create_menu_item(self, db_session: Session) -> None:
        """Test creating a menu item."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        category_service = CategoryService(db_session)
        category = category_service.create(
            CategoryCreateRequest(name="Main Course", restaurant_id=restaurant.id)
        )

        service = MenuItemService(db_session)
        data = MenuItemCreateRequest(
            name="Pho Bo",
            description="Vietnamese beef noodle soup",
            sell_price=Decimal("85000"),
            cost_price=Decimal("45000"),
            category_id=category.id,
            preparation_time=20,
        )
        item = service.create(data)

        assert item.id is not None
        assert item.name == "Pho Bo"
        assert item.sell_price == Decimal("85000")
        assert item.state == MenuItemState.DRAFT

    def test_get_menu_items_by_category(self, db_session: Session) -> None:
        """Test getting menu items filtered by category."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        category_service = CategoryService(db_session)
        category1 = category_service.create(
            CategoryCreateRequest(name="Cat 1", restaurant_id=restaurant.id)
        )
        category2 = category_service.create(
            CategoryCreateRequest(name="Cat 2", restaurant_id=restaurant.id)
        )

        service = MenuItemService(db_session)
        service.create(
            MenuItemCreateRequest(
                name="Item 1",
                sell_price=Decimal("10000"),
                cost_price=Decimal("5000"),
                category_id=category1.id,
                preparation_time=10,
            )
        )
        service.create(
            MenuItemCreateRequest(
                name="Item 2",
                sell_price=Decimal("20000"),
                cost_price=Decimal("10000"),
                category_id=category1.id,
                preparation_time=15,
            )
        )
        service.create(
            MenuItemCreateRequest(
                name="Item 3",
                sell_price=Decimal("30000"),
                cost_price=Decimal("15000"),
                category_id=category2.id,
                preparation_time=20,
            )
        )

        items = service.get_all(category_id=category1.id)
        assert len(items) == 2
        assert all(item.category_id == category1.id for item in items)

    def test_update_menu_item_state(self, db_session: Session) -> None:
        """Test updating menu item state."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        category_service = CategoryService(db_session)
        category = category_service.create(
            CategoryCreateRequest(name="Main", restaurant_id=restaurant.id)
        )

        service = MenuItemService(db_session)
        item = service.create(
            MenuItemCreateRequest(
                name="Test Item",
                sell_price=Decimal("10000"),
                cost_price=Decimal("5000"),
                category_id=category.id,
                preparation_time=10,
            )
        )

        updated = service.update(item.id, MenuItemUpdateRequest(state=MenuItemState.PUBLISHED))
        assert updated is not None
        assert updated.state == MenuItemState.PUBLISHED
