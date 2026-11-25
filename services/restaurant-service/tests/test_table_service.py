"""TestTableService definition."""

import pytest
from sqlalchemy.orm import Session

from app.models.table_status import TableStatus
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.schemas.table.table_create_request import TableCreateRequest
from app.services.branch.branch_service import BranchService
from app.services.restaurant.restaurant_service import RestaurantService
from app.services.table.table_service import TableService

pytestmark = pytest.mark.unit


class TestTableService:
    """Tests for TableService."""

    def test_create_table(self, db_session: Session) -> None:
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
