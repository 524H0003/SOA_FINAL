"""TableController implementing UC-010 table CRUD and merge/transfer/split operations."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE, ORDER_CREATE, has_permission
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.table_status import TableStatus
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.table.table_operation_request import TableOperationRequest
from app.schemas.table.table_operation_response import TableOperationResponse
from app.schemas.table.table_response import TableResponse
from app.schemas.table.table_update_request import TableUpdateRequest
from app.services.table.table_service import TableService


@router(prefix="/api/v1/tables")
class TableController:
    """Dining table management endpoints guarded by ORDER_CREATE / MENU_MANAGE and branch scope."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize TableController."""
        self.service = TableService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[TableResponse], summary="List Tables (UC-010)")
    async def list_tables(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        area_name: str | None = Query(None),
        table_status: TableStatus | None = Query(None, alias="status"),
    ) -> list[TableResponse]:
        """List dining tables scoped to caller's assigned branch when branch-bound."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, MENU_MANAGE])
        effective_branch_id = branch_id or claims.branch_id
        if effective_branch_id is not None:
            self.auth.enforce_branch_scope(claims, effective_branch_id)
        return self.service.list_tables(
            branch_id=effective_branch_id,
            area_name=area_name,
            table_status=table_status,
        )

    @get("/{table_id}", response_model=TableResponse, summary="Get Table Detail (UC-010)")
    async def get_table(self, table_id: str, request: Request) -> TableResponse:
        """Retrieve a single dining table within branch scope."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, MENU_MANAGE])
        table = self.service.get_by_id(table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        self.auth.enforce_branch_scope(claims, table.branch_id)
        return self.service.to_response(table)

    @post(
        "",
        response_model=TableResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Table (UC-010)",
    )
    async def create_table(self, body: TableCreateRequest, request: Request) -> TableResponse:
        """Create a table with unique table_number in the target branch."""
        claims = await self.auth.require_permission(request, MENU_MANAGE)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return self.service.create(body)

    @patch("/{table_id}", response_model=TableResponse, summary="Update Table (UC-010)")
    async def update_table(
        self,
        table_id: str,
        body: TableUpdateRequest,
        request: Request,
    ) -> TableResponse:
        """Update table area/capacity/QR or cancel RESERVED status."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, MENU_MANAGE])
        is_structural_edit = (
            body.table_number is not None
            or body.area_name is not None
            or body.capacity is not None
            or body.regenerate_qr
        )
        if is_structural_edit and not has_permission(
            claims.permissions_bitmask,
            MENU_MANAGE,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "INSUFFICIENT_PERMISSION",
                    "message": "Permission denied for table configuration changes",
                },
            )
        table = self.service.get_by_id(table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        self.auth.enforce_branch_scope(claims, table.branch_id)
        return self.service.update(table_id, body)

    @post(
        "/operations",
        response_model=TableOperationResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Execute Table Merge/Transfer/Split (UC-010)",
    )
    async def execute_operation(
        self,
        body: TableOperationRequest,
        request: Request,
    ) -> TableOperationResponse:
        """Execute and audit a table MERGE, TRANSFER, or SPLIT operation."""
        claims = await self.auth.require_permission(request, ORDER_CREATE)
        table = self.service.get_by_id(body.table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Source table not found"},
            )
        self.auth.enforce_branch_scope(claims, table.branch_id)
        operation = self.service.execute_operation(body, operated_by=claims.sub)
        return TableOperationResponse.model_validate(operation)

    @delete(
        "/{table_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Table (UC-010)",
    )
    async def delete_table(self, table_id: str, request: Request) -> None:
        """Soft-delete a table with no active dining session."""
        claims = await self.auth.require_permission(request, MENU_MANAGE)
        table = self.service.get_by_id(table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        self.auth.enforce_branch_scope(claims, table.branch_id)
        self.service.soft_delete(table_id)
