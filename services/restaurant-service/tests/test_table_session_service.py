"""TestTableSessionService definition."""

import pytest
from sqlalchemy.orm import Session

from app.models.table_session_status import TableSessionStatus
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.table_session.table_session_close_request import TableSessionCloseRequest
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest
from app.services.branch.branch_service import BranchService
from app.services.restaurant.restaurant_service import RestaurantService
from app.services.table.table_service import TableService
from app.services.table_session.table_session_service import TableSessionService

pytestmark = pytest.mark.unit


class TestTableSessionService:
    """Tests for TableSessionService."""

    def test_open_table_session(self, db_session: Session) -> None:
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

    def test_cannot_open_duplicate_session(self, db_session: Session) -> None:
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

    def test_close_table_session(self, db_session: Session) -> None:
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
