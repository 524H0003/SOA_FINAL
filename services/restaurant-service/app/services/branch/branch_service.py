"""BranchService implementing UC-008 branch lifecycle with active session/order guards."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.order_client import OrderClient
from app.models.branch import Branch
from app.models.restaurant import Restaurant
from app.models.table import Table
from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.branch.branch_update_request import BranchUpdateRequest


class BranchService:
    """Business logic for Branch CRUD, serving toggles, and bulk area renames."""

    def __init__(self, db: Session, order_client: OrderClient | None = None) -> None:
        """Initialize BranchService with DB session and optional OrderClient."""
        self.db = db
        self.order_client = order_client or OrderClient()

    def list_branches(self, restaurant_id: str | None = None) -> list[Branch]:
        """List non-deleted branches optionally filtered by restaurant_id."""
        query = self.db.query(Branch).filter(Branch.is_deleted.is_(False))
        if restaurant_id:
            query = query.filter(Branch.restaurant_id == restaurant_id)
        return query.order_by(Branch.name.asc()).all()

    def get_by_id(self, branch_id: str) -> Branch | None:
        """Return a non-deleted branch by UUID."""
        return (
            self.db.query(Branch)
            .filter(Branch.id == branch_id, Branch.is_deleted.is_(False))
            .first()
        )

    def _has_open_table_sessions(self, branch_id: str) -> bool:
        """Return True if any non-deleted OPEN table session exists for the branch."""
        return (
            self.db.query(TableSession)
            .filter(
                TableSession.branch_id == branch_id,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
            is not None
        )

    def create(self, data: BranchCreateRequest) -> Branch:
        """Create a branch under an existing non-deleted restaurant (UC-008)."""
        restaurant = (
            self.db.query(Restaurant)
            .filter(Restaurant.id == data.restaurant_id, Restaurant.is_deleted.is_(False))
            .first()
        )
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        branch = Branch(
            restaurant_id=data.restaurant_id,
            name=data.name,
            address=data.address,
            phone=data.phone,
            is_serving=data.is_serving,
            is_deleted=False,
        )
        self.db.add(branch)
        self.db.commit()
        self.db.refresh(branch)
        return branch

    async def update(
        self,
        branch_id: str,
        data: BranchUpdateRequest,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> Branch:
        """Update branch fields; block disabling service when active sessions/orders exist."""
        branch = self.get_by_id(branch_id)
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        if data.is_serving is False and branch.is_serving:
            if self._has_open_table_sessions(branch_id):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "BRANCH_HAS_ACTIVE_SESSIONS",
                        "message": "Cannot disable branch while open table sessions exist",
                    },
                )
            if await self.order_client.has_active_branch_orders(
                branch_id,
                cookies=cookies,
                request_id=request_id,
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "BRANCH_HAS_ACTIVE_ORDERS",
                        "message": "Cannot disable branch while active orders exist",
                    },
                )
        if data.name is not None:
            branch.name = data.name
        if data.address is not None:
            branch.address = data.address
        if data.phone is not None:
            branch.phone = data.phone
        if data.is_serving is not None:
            branch.is_serving = data.is_serving
        self.db.commit()
        self.db.refresh(branch)
        return branch

    def soft_delete(self, branch_id: str) -> None:
        """Soft-delete a branch when no active sessions remain (BR-017)."""
        branch = self.get_by_id(branch_id)
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        if self._has_open_table_sessions(branch_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "BRANCH_HAS_ACTIVE_SESSIONS",
                    "message": "Cannot delete branch while open table sessions exist",
                },
            )
        branch.is_deleted = True
        branch.is_serving = False
        self.db.commit()

    def rename_table_area(
        self,
        *,
        branch_id: str,
        old_area_name: str,
        new_area_name: str,
    ) -> int:
        """Bulk rename area_name across all non-deleted tables in a branch (UC-010)."""
        branch = self.get_by_id(branch_id)
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        tables = (
            self.db.query(Table)
            .filter(
                Table.branch_id == branch_id,
                Table.area_name == old_area_name,
                Table.is_deleted.is_(False),
            )
            .all()
        )
        for table in tables:
            table.area_name = new_area_name
        self.db.commit()
        return len(tables)
