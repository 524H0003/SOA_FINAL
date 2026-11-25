"""Tests for Restaurant Service."""

from decimal import Decimal

import pytest
from app.models.branch import BranchStatus
from app.models.menu_item import MenuItemState
from app.models.table import TableSessionStatus, TableStatus
from app.schemas.restaurant_schemas import (
    BranchCreateRequest,
    CategoryCreateRequest,
    MenuItemCreateRequest,
    MenuItemUpdateRequest,
    RestaurantCreateRequest,
    RestaurantUpdateRequest,
    TableCreateRequest,
    TableSessionCloseRequest,
    TableSessionOpenRequest,
)
from app.services.branch_service import BranchService
from app.services.category_service import CategoryService
from app.services.menu_item_service import MenuItemService
from app.services.restaurant_service import RestaurantService
from app.services.table_service import TableService
from app.services.table_session_service import TableSessionService
from sqlalchemy.orm import Session


class TestRestaurantService:
    """Tests for RestaurantService."""

    def test_create_restaurant(self, db_session: Session):
        """Test creating a restaurant."""
        service = RestaurantService(db_session)
        data = RestaurantCreateRequest(
            name="Test Restaurant",
            address="123 Test St",
            phone="0901234567",
        )
        restaurant = service.create(data)

        assert restaurant.id is not None
        assert restaurant.name == "Test Restaurant"
        assert restaurant.address == "123 Test St"
        assert restaurant.phone == "0901234567"

    def test_get_restaurant_by_id(self, db_session: Session):
        """Test getting restaurant by ID."""
        service = RestaurantService(db_session)
        data = RestaurantCreateRequest(name="Test Restaurant")
        created = service.create(data)

        found = service.get_by_id(created.id)
        assert found is not None
        assert found.id == created.id
        assert found.name == "Test Restaurant"

    def test_get_all_restaurants(self, db_session: Session):
        """Test getting all restaurants."""
        service = RestaurantService(db_session)
        service.create(RestaurantCreateRequest(name="Restaurant 1"))
        service.create(RestaurantCreateRequest(name="Restaurant 2"))

        restaurants = service.get_all()
        assert len(restaurants) == 2

    def test_update_restaurant(self, db_session: Session):
        """Test updating a restaurant."""
        service = RestaurantService(db_session)
        created = service.create(RestaurantCreateRequest(name="Original"))

        updated = service.update(created.id, RestaurantUpdateRequest(name="Updated"))
        assert updated is not None
        assert updated.name == "Updated"

    def test_delete_restaurant(self, db_session: Session):
        """Test deleting a restaurant."""
        service = RestaurantService(db_session)
        created = service.create(RestaurantCreateRequest(name="To Delete"))

        result = service.delete(created.id)
        assert result is True

        found = service.get_by_id(created.id)
        assert found is None


class TestBranchService:
    """Tests for BranchService."""

    def test_create_branch(self, db_session: Session):
        """Test creating a branch."""
        # First create a restaurant
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        service = BranchService(db_session)
        data = BranchCreateRequest(
            name="Test Branch",
            address="123 Branch St",
            phone="0901234567",
            restaurant_id=restaurant.id,
        )
        branch = service.create(data)

        assert branch.id is not None
        assert branch.name == "Test Branch"
        assert branch.restaurant_id == restaurant.id
        assert branch.status == BranchStatus.OPEN

    def test_get_branches_by_restaurant(self, db_session: Session):
        """Test getting branches filtered by restaurant."""
        restaurant_service = RestaurantService(db_session)
        restaurant1 = restaurant_service.create(RestaurantCreateRequest(name="Restaurant 1"))
        restaurant2 = restaurant_service.create(RestaurantCreateRequest(name="Restaurant 2"))

        service = BranchService(db_session)
        service.create(BranchCreateRequest(name="Branch 1", restaurant_id=restaurant1.id))
        service.create(BranchCreateRequest(name="Branch 2", restaurant_id=restaurant1.id))
        service.create(BranchCreateRequest(name="Branch 3", restaurant_id=restaurant2.id))

        branches = service.get_all(restaurant_id=restaurant1.id)
        assert len(branches) == 2
        assert all(b.restaurant_id == restaurant1.id for b in branches)


class TestCategoryService:
    """Tests for CategoryService."""

    def test_create_category(self, db_session: Session):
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


class TestMenuItemService:
    """Tests for MenuItemService."""

    def test_create_menu_item(self, db_session: Session):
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

    def test_get_menu_items_by_category(self, db_session: Session):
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

    def test_update_menu_item_state(self, db_session: Session):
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


class TestTableService:
    """Tests for TableService."""

    def test_create_table(self, db_session: Session):
        """Test creating a table."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        branch_service = BranchService(db_session)
        branch = branch_service.create(
            BranchCreateRequest(name="Branch 1", restaurant_id=restaurant.id)
        )

        service = TableService(db_session)
        data = TableCreateRequest(number="T01", capacity=4, branch_id=branch.id)
        table = service.create(data)

        assert table.id is not None
        assert table.number == "T01"
        assert table.capacity == 4
        assert table.branch_id == branch.id
        assert table.status == TableStatus.AVAILABLE


class TestTableSessionService:
    """Tests for TableSessionService."""

    def test_open_table_session(self, db_session: Session):
        """Test opening a table session."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        branch_service = BranchService(db_session)
        branch = branch_service.create(
            BranchCreateRequest(name="Branch 1", restaurant_id=restaurant.id)
        )

        table_service = TableService(db_session)
        table = table_service.create(
            TableCreateRequest(number="T01", capacity=4, branch_id=branch.id)
        )

        service = TableSessionService(db_session)
        data = TableSessionOpenRequest(
            table_id=table.id,
            branch_id=branch.id,
            opened_by="user-123",
        )
        session = service.open_session(data)

        assert session.id is not None
        assert session.table_id == table.id
        assert session.branch_id == branch.id
        assert session.opened_by == "user-123"
        assert session.status == TableSessionStatus.OPEN

    def test_cannot_open_duplicate_session(self, db_session: Session):
        """Test that opening a duplicate session for same table fails."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        branch_service = BranchService(db_session)
        branch = branch_service.create(
            BranchCreateRequest(name="Branch 1", restaurant_id=restaurant.id)
        )

        table_service = TableService(db_session)
        table = table_service.create(
            TableCreateRequest(number="T01", capacity=4, branch_id=branch.id)
        )

        service = TableSessionService(db_session)
        data = TableSessionOpenRequest(
            table_id=table.id,
            branch_id=branch.id,
            opened_by="user-123",
        )
        service.open_session(data)

        # Try to open another session for same table
        with pytest.raises(ValueError, match="already has an open session"):
            service.open_session(data)

    def test_close_table_session(self, db_session: Session):
        """Test closing a table session."""
        restaurant_service = RestaurantService(db_session)
        restaurant = restaurant_service.create(RestaurantCreateRequest(name="Test Restaurant"))

        branch_service = BranchService(db_session)
        branch = branch_service.create(
            BranchCreateRequest(name="Branch 1", restaurant_id=restaurant.id)
        )

        table_service = TableService(db_session)
        table = table_service.create(
            TableCreateRequest(number="T01", capacity=4, branch_id=branch.id)
        )

        service = TableSessionService(db_session)
        session = service.open_session(
            TableSessionOpenRequest(table_id=table.id, branch_id=branch.id, opened_by="user-123")
        )

        closed = service.close_session(session.id, TableSessionCloseRequest(closed_by="user-123"))
        assert closed is not None
        assert closed.status == TableSessionStatus.CLOSED
        assert closed.closed_at is not None
        assert closed.closed_by == "user-123"
