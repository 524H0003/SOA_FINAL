"""SupplierController implementing UC-042 contracted supplier CRUD."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    INVENTORY_MAN,
    ORDER_PROCESS,
    PO_MANAGE,
    SHELF_LIFE_CONFIG,
    SUPPLIER_MANAGE,
)
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.procurement.supplier_create_request import SupplierCreateRequest
from app.schemas.procurement.supplier_response import SupplierResponse
from app.schemas.procurement.supplier_sku_response import SupplierSkuResponse
from app.schemas.procurement.supplier_sku_upsert_request import SupplierSkuUpsertRequest
from app.schemas.procurement.supplier_update_request import SupplierUpdateRequest
from app.services.procurement.supplier_service import SupplierService


@router(prefix="/api/v1/suppliers")
class SupplierController:
    """Contracted supplier endpoints guarded by SUPPLIER_MANAGE (UC-042)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize SupplierController."""
        self.service = SupplierService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[SupplierResponse], summary="List Suppliers (UC-042)")
    async def list_suppliers(
        self,
        request: Request,
        active_only: bool = Query(False),
    ) -> list[SupplierResponse]:
        """List non-deleted contracted suppliers."""
        await self.auth.require_any_permission(
            request,
            [SUPPLIER_MANAGE, PO_MANAGE, INVENTORY_MAN, SHELF_LIFE_CONFIG, ORDER_PROCESS],
        )
        return [
            SupplierResponse.model_validate(s)
            for s in self.service.list_suppliers(active_only=active_only)
        ]

    @get(
        "/skus",
        response_model=list[SupplierSkuResponse],
        summary="List All Supplier SKU Mappings",
    )
    async def list_all_supplier_skus(self, request: Request) -> list[SupplierSkuResponse]:
        """List all supplier-to-ingredient SKU mappings across active suppliers."""
        await self.auth.require_any_permission(request, [SUPPLIER_MANAGE, PO_MANAGE, INVENTORY_MAN])
        return [SupplierSkuResponse.model_validate(m) for m in self.service.list_all_skus()]

    @get(
        "/{supplier_id}",
        response_model=SupplierResponse,
        summary="Get Supplier (UC-042)",
    )
    async def get_supplier(self, supplier_id: str, request: Request) -> SupplierResponse:
        """Retrieve a contracted supplier by UUID."""
        await self.auth.require_any_permission(request, [SUPPLIER_MANAGE, PO_MANAGE])
        supplier = self.service.get_by_id(supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SUPPLIER_NOT_FOUND", "message": "Supplier not found"},
            )
        return SupplierResponse.model_validate(supplier)

    @post(
        "",
        response_model=SupplierResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Supplier (UC-042)",
    )
    async def create_supplier(
        self,
        body: SupplierCreateRequest,
        request: Request,
    ) -> SupplierResponse:
        """Register a contracted supplier (SUPPLIER_MANAGE)."""
        await self.auth.require_permission(request, SUPPLIER_MANAGE)
        return SupplierResponse.model_validate(self.service.create(body))

    @patch(
        "/{supplier_id}",
        response_model=SupplierResponse,
        summary="Update Supplier (UC-042)",
    )
    async def update_supplier(
        self,
        supplier_id: str,
        body: SupplierUpdateRequest,
        request: Request,
    ) -> SupplierResponse:
        """Partially update a supplier profile or active status."""
        await self.auth.require_permission(request, SUPPLIER_MANAGE)
        return SupplierResponse.model_validate(self.service.update(supplier_id, body))

    @delete(
        "/{supplier_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Supplier (UC-042)",
    )
    async def delete_supplier(self, supplier_id: str, request: Request) -> None:
        """Soft-delete a supplier preserving historical PO references."""
        await self.auth.require_permission(request, SUPPLIER_MANAGE)
        self.service.soft_delete(supplier_id)

    @get(
        "/{supplier_id}/skus",
        response_model=list[SupplierSkuResponse],
        summary="List Supplier SKU Mappings",
    )
    async def list_supplier_skus(
        self,
        supplier_id: str,
        request: Request,
    ) -> list[SupplierSkuResponse]:
        """List vendor SKU-to-ingredient mappings for a supplier."""
        await self.auth.require_any_permission(request, [SUPPLIER_MANAGE, PO_MANAGE, INVENTORY_MAN])
        return [SupplierSkuResponse.model_validate(m) for m in self.service.list_skus(supplier_id)]

    @post(
        "/{supplier_id}/skus",
        response_model=SupplierSkuResponse,
        summary="Map Supplier SKU to Ingredient",
    )
    async def upsert_supplier_sku(
        self,
        supplier_id: str,
        body: SupplierSkuUpsertRequest,
        request: Request,
    ) -> SupplierSkuResponse:
        """Bind a supplier-specific SKU code to an internal ingredient UUID."""
        await self.auth.require_permission(request, SUPPLIER_MANAGE)
        return SupplierSkuResponse.model_validate(self.service.upsert_sku(supplier_id, body))
