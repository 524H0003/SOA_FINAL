"""BranchController implementing UC-008 branch lifecycle and UC-010 branch tables/areas."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE, ORDER_CREATE
from sqlalchemy.orm import Session

from app.clients.order_client import OrderClient
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.branch.branch_response import BranchResponse
from app.schemas.branch.branch_update_request import BranchUpdateRequest
from app.schemas.branch.table_area_rename_request import TableAreaRenameRequest
from app.schemas.table.table_response import TableResponse
from app.services.branch.branch_service import BranchService
from app.services.table.table_service import TableService


def get_order_client() -> OrderClient:
    """Dependency factory returning an OrderClient instance."""
    return OrderClient()


@router(prefix="/api/v1/branches")
class BranchController:
    """Branch CRUD (UC-008) plus branch-scoped table listing and area rename (UC-010)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        order_client: OrderClient = Depends(get_order_client),
    ) -> None:
        """Initialize BranchController."""
        self.service = BranchService(db, order_client=order_client)
        self.table_service = TableService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[BranchResponse], summary="List Branches (UC-007)")
    async def list_branches(
        self,
        restaurant_id: str | None = Query(None),
    ) -> list[BranchResponse]:
        """Publicly list active branches."""
        return [
            BranchResponse.model_validate(b)
            for b in self.service.list_branches(restaurant_id=restaurant_id)
        ]

    @get("/{branch_id}", response_model=BranchResponse, summary="Get Branch Detail (UC-008)")
    async def get_branch(self, branch_id: str) -> BranchResponse:
        """Return branch detail or 404."""
        branch = self.service.get_by_id(branch_id)
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        return BranchResponse.model_validate(branch)

    @post(
        "",
        response_model=BranchResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Branch (UC-008)",
    )
    async def create_branch(
        self,
        body: BranchCreateRequest,
        request: Request,
    ) -> BranchResponse:
        """Create a branch under an existing restaurant (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return BranchResponse.model_validate(self.service.create(body))

    @patch("/{branch_id}", response_model=BranchResponse, summary="Update Branch (UC-008)")
    async def update_branch(
        self,
        branch_id: str,
        body: BranchUpdateRequest,
        request: Request,
    ) -> BranchResponse:
        """Update branch info or toggle serving state after checking active sessions/orders."""
        await self.auth.require_permission(request, MENU_MANAGE)
        request_id = getattr(request.state, "request_id", None)
        branch = await self.service.update(
            branch_id,
            body,
            cookies=dict(request.cookies),
            request_id=str(request_id) if request_id is not None else None,
        )
        return BranchResponse.model_validate(branch)

    @delete(
        "/{branch_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Branch (UC-008)",
    )
    async def delete_branch(self, branch_id: str, request: Request) -> None:
        """Soft-delete a branch when no active sessions exist (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        self.service.soft_delete(branch_id)

    @get(
        "/{branch_id}/tables",
        response_model=list[TableResponse],
        summary="List Branch Tables and Active Sessions (UC-010)",
    )
    async def list_branch_tables(
        self,
        branch_id: str,
        request: Request,
        area_name: str | None = Query(None),
    ) -> list[TableResponse]:
        """List dining tables and active sessions for a branch within caller's branch scope."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, MENU_MANAGE])
        self.auth.enforce_branch_scope(claims, branch_id)
        if self.service.get_by_id(branch_id) is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        return self.table_service.list_tables(branch_id=branch_id, area_name=area_name)

    @patch(
        "/{branch_id}/table-areas",
        summary="Rename Dining Area Across Branch Tables (UC-010)",
    )
    async def rename_table_areas(
        self,
        branch_id: str,
        body: TableAreaRenameRequest,
        request: Request,
    ) -> dict[str, int | str]:
        """Bulk rename area_name across all tables in a branch."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, MENU_MANAGE])
        self.auth.enforce_branch_scope(claims, branch_id)
        updated_count = self.service.rename_table_area(
            branch_id=branch_id,
            old_area_name=body.old_area_name,
            new_area_name=body.new_area_name,
        )
        return {
            "branch_id": branch_id,
            "old_area_name": body.old_area_name,
            "new_area_name": body.new_area_name,
            "updated_count": updated_count,
        }
