"""WarehouseController implementing UC-019 default branch warehouse endpoints."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN, ORDER_PROCESS
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.warehouse.warehouse_create_request import WarehouseCreateRequest
from app.schemas.warehouse.warehouse_response import WarehouseResponse
from app.schemas.warehouse.warehouse_update_request import WarehouseUpdateRequest
from app.services.warehouse.warehouse_service import WarehouseService


@router(prefix="/api/v1/warehouses")
class WarehouseController:
    """Warehouse endpoints enforcing 1 branch = 1 default warehouse (UC-019)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
    ) -> None:
        """Initialize WarehouseController."""
        self.service = WarehouseService(db, restaurant_client=restaurant_client)
        self.auth = AuthGuard(auth_client)

    @get(
        "/default",
        response_model=WarehouseResponse,
        summary="Get Default Branch Warehouse (UC-019)",
    )
    async def get_default_warehouse(
        self,
        request: Request,
        branch_id: str = Query(..., min_length=1),
    ) -> WarehouseResponse:
        """Return the single default warehouse for a branch within caller scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, branch_id, allow_none_branch_id=False)
        return WarehouseResponse.model_validate(self.service.get_default_for_branch(branch_id))

    @get("", response_model=list[WarehouseResponse], summary="List Warehouses (UC-019)")
    async def list_warehouses(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[WarehouseResponse]:
        """List non-deleted warehouses scoped to caller branch."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch, allow_none_branch_id=False)
        return [
            WarehouseResponse.model_validate(w)
            for w in self.service.list_warehouses(branch_id=effective_branch)
        ]

    @get(
        "/{warehouse_id}",
        response_model=WarehouseResponse,
        summary="Get Warehouse (UC-019)",
    )
    async def get_warehouse(self, warehouse_id: str, request: Request) -> WarehouseResponse:
        """Retrieve a warehouse by UUID within caller branch scope."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        warehouse = self.service.get_by_id(warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )
        self.auth.enforce_branch_scope(claims, warehouse.branch_id, allow_none_branch_id=False)
        return WarehouseResponse.model_validate(warehouse)

    @post(
        "",
        response_model=WarehouseResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Branch Warehouse (UC-019)",
    )
    async def create_warehouse(
        self,
        body: WarehouseCreateRequest,
        request: Request,
    ) -> WarehouseResponse:
        """Verify branch via Restaurant Service and create a warehouse."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, body.branch_id, allow_none_branch_id=False)
        request_id = getattr(request.state, "request_id", None)
        created = await self.service.create(
            body,
            cookies=dict(request.cookies),
            request_id=str(request_id) if request_id is not None else None,
        )
        return WarehouseResponse.model_validate(created)

    @patch(
        "/{warehouse_id}",
        response_model=WarehouseResponse,
        summary="Update Warehouse (UC-019)",
    )
    async def update_warehouse(
        self,
        warehouse_id: str,
        body: WarehouseUpdateRequest,
        request: Request,
    ) -> WarehouseResponse:
        """Update warehouse configuration within branch scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        existing = self.service.get_by_id(warehouse_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id, allow_none_branch_id=False)
        return WarehouseResponse.model_validate(self.service.update(warehouse_id, body))

    @delete(
        "/{warehouse_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Warehouse (UC-019)",
    )
    async def delete_warehouse(self, warehouse_id: str, request: Request) -> None:
        """Soft-delete a warehouse when empty and hold-free."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        existing = self.service.get_by_id(warehouse_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id, allow_none_branch_id=False)
        self.service.soft_delete(warehouse_id)
