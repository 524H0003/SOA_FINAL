"""Test Restaurant Service module."""

import pytest
from sqlalchemy.orm import Session

from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_update_request import RestaurantUpdateRequest
from app.services.restaurant.restaurant_service import RestaurantService

pytestmark = pytest.mark.unit


class TestRestaurantService:
    """Tests for RestaurantService."""

    def test_create_restaurant(self, db_session: Session) -> None:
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

    def test_get_restaurant_by_id(self, db_session: Session) -> None:
        """Test getting restaurant by ID."""
        service = RestaurantService(db_session)
        data = RestaurantCreateRequest(name="Test Restaurant")
        created = service.create(data)

        found = service.get_by_id(created.id)
        assert found is not None
        assert found.id == created.id
        assert found.name == "Test Restaurant"

    def test_get_all_restaurants(self, db_session: Session) -> None:
        """Test getting all restaurants."""
        service = RestaurantService(db_session)
        service.create(RestaurantCreateRequest(name="Restaurant 1"))
        service.create(RestaurantCreateRequest(name="Restaurant 2"))

        restaurants = service.get_all()
        assert len(restaurants) == 2

    def test_update_restaurant(self, db_session: Session) -> None:
        """Test updating a restaurant."""
        service = RestaurantService(db_session)
        created = service.create(RestaurantCreateRequest(name="Original"))

        updated = service.update(created.id, RestaurantUpdateRequest(name="Updated"))
        assert updated is not None
        assert updated.name == "Updated"

    def test_delete_restaurant(self, db_session: Session) -> None:
        """Test deleting a restaurant."""
        service = RestaurantService(db_session)
        created = service.create(RestaurantCreateRequest(name="To Delete"))

        result = service.delete(created.id)
        assert result is True

        found = service.get_by_id(created.id)
        assert found is None
