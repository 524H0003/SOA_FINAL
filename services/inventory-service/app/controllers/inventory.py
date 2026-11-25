"""Inventory controller providing CRUD operations for inventories."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.inventory.inventory_response import InventoryResponse
from app.schemas.inventory.inventory_schemas import InventoryCreateRequest
from app.schemas.inventory.inventory_update_request import InventoryUpdateRequest
from app.services.inventory.inventory_service import InventoryService


@router(prefix="/inventories", tags=["Inventories"])
class InventoryController:
    """Inventory controller for managing inventory operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the inventory controller."""
        self.inventoryService = InventoryService(db)

    @post(
        "",
        response_model=InventoryResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Inventory",
    )
    def create_inventory(self, request: InventoryCreateRequest) -> InventoryResponse:
        """Create a new inventory record."""
        existing = self.inventoryService.get_inventory_by_warehouse_ingredient(
            request.warehouse_id, request.ingredient_id
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Inventory for this warehouse and ingredient already exists",
            )
        inventory = self.inventoryService.create_inventory(request)
        return InventoryResponse.model_validate(inventory)

    @get(
        "",
        response_model=list[InventoryResponse],
        summary="List All Inventories",
    )
    def list_inventories(
        self,
        warehouse_id: str | None = None,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[InventoryResponse]:
        """List all inventories."""
        if warehouse_id:
            inventories = self.inventoryService.list_inventories_by_warehouse(
                warehouse_id, skip, limit
            )
        else:
            inventories = self.inventoryService.list_inventories(skip, limit)
        return [InventoryResponse.model_validate(inv) for inv in inventories]

    @get(
        "/{inventory_id}",
        response_model=InventoryResponse,
        summary="Get Inventory by ID",
    )
    def get_inventory(self, inventory_id: str) -> InventoryResponse:
        """Get inventory by ID."""
        inventory = self.inventoryService.get_inventory(inventory_id)
        if not inventory:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")
        return InventoryResponse.model_validate(inventory)

    @put(
        "/{inventory_id}",
        response_model=InventoryResponse,
        summary="Update Inventory",
    )
    def update_inventory(
        self, inventory_id: str, request: InventoryUpdateRequest
    ) -> InventoryResponse:
        """Update inventory record."""
        inventory = self.inventoryService.get_inventory(inventory_id)
        if not inventory:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")
        updates: dict[str, object] = {}
        if request.quantity is not None:
            updates["quantity"] = request.quantity
        if request.unit is not None:
            updates["unit"] = request.unit
        if request.min_threshold is not None:
            updates["min_threshold"] = request.min_threshold
        if request.max_threshold is not None:
            updates["max_threshold"] = request.max_threshold
        updated = self.inventoryService.update_inventory(inventory_id, **updates)
        return InventoryResponse.model_validate(updated)

    @delete(
        "/{inventory_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Inventory",
    )
    def delete_inventory(self, inventory_id: str) -> None:
        """Delete inventory record."""
        if not self.inventoryService.delete_inventory(inventory_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")
