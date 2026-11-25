"""Warehouse controller providing CRUD operations for warehouses."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.warehouse.warehouse_create_request import WarehouseCreateRequest
from app.schemas.warehouse.warehouse_response import WarehouseResponse
from app.schemas.warehouse.warehouse_update_request import WarehouseUpdateRequest
from app.services.warehouse.warehouse_service import WarehouseService


@router(prefix="/warehouses", tags=["Warehouses"])
class WarehouseController:
    """Warehouse controller for managing warehouse operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the warehouse controller."""
        self.warehouseService = WarehouseService(db)

    @post(
        "",
        response_model=WarehouseResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Warehouse",
    )
    def create_warehouse(self, request: WarehouseCreateRequest) -> WarehouseResponse:
        """Create a new warehouse."""
        existing = self.warehouseService.get_warehouse_by_code(request.code)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Warehouse with code {request.code} already exists",
            )
        warehouse = self.warehouseService.create_warehouse(request)
        return WarehouseResponse.model_validate(warehouse)

    @get(
        "",
        response_model=list[WarehouseResponse],
        summary="List All Warehouses",
    )
    def list_warehouses(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[WarehouseResponse]:
        """List all warehouses."""
        warehouses = self.warehouseService.list_warehouses(skip, limit)
        return [WarehouseResponse.model_validate(w) for w in warehouses]

    @get(
        "/{warehouse_id}",
        response_model=WarehouseResponse,
        summary="Get Warehouse by ID",
    )
    def get_warehouse(self, warehouse_id: str) -> WarehouseResponse:
        """Get warehouse by ID."""
        warehouse = self.warehouseService.get_warehouse(warehouse_id)
        if not warehouse:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")
        return WarehouseResponse.model_validate(warehouse)

    @put(
        "/{warehouse_id}",
        response_model=WarehouseResponse,
        summary="Update Warehouse",
    )
    def update_warehouse(
        self, warehouse_id: str, request: WarehouseUpdateRequest
    ) -> WarehouseResponse:
        """Update warehouse."""
        warehouse = self.warehouseService.get_warehouse(warehouse_id)
        if not warehouse:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")
        updates: dict[str, object] = {}
        if request.code is not None:
            updates["code"] = request.code
        if request.name is not None:
            updates["name"] = request.name
        if request.branch_id is not None:
            updates["branch_id"] = request.branch_id
        if request.description is not None:
            updates["description"] = request.description
        updated = self.warehouseService.update_warehouse(warehouse_id, **updates)
        return WarehouseResponse.model_validate(updated)

    @delete(
        "/{warehouse_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Warehouse",
    )
    def delete_warehouse(self, warehouse_id: str) -> None:
        """Delete warehouse."""
        if not self.warehouseService.delete_warehouse(warehouse_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")
