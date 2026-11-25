"""TestBranchService definition."""

import pytest
from sqlalchemy.orm import Session

from app.models.branch_status import BranchStatus
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.services.branch.branch_service import BranchService
from app.services.restaurant.restaurant_service import RestaurantService

pytestmark = pytest.mark.unit


class TestBranchService:
    """Tests for BranchService."""

    def test_create_branch(self, db_session: Session) -> None:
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

    def test_get_branches_by_restaurant(self, db_session: Session) -> None:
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
