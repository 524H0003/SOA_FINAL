"""Inventory Ledger controller providing read operations for inventory ledger entries."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.inventory.inventory_ledger_response import InventoryLedgerResponse
from app.services.inventory.inventory_ledger_service import InventoryLedgerService


@router(prefix="/inventory-ledger", tags=["Inventory Ledger"])
class InventoryLedgerController:
    """Inventory Ledger controller for managing inventory ledger operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the inventory ledger controller."""
        self.inventoryLedgerService = InventoryLedgerService(db)

    @get(
        "",
        response_model=list[InventoryLedgerResponse],
        summary="List Inventory Ledger Entries",
    )
    def list_inventory_ledger(
        self,
        warehouse_id: str | None = None,
        ingredient_id: str | None = None,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[InventoryLedgerResponse]:
        """List inventory ledger entries."""
        entries = self.inventoryLedgerService.list_ledger_entries(
            warehouse_id, ingredient_id, skip, limit
        )
        return [InventoryLedgerResponse.model_validate(e) for e in entries]

    @get(
        "/{entry_id}",
        response_model=InventoryLedgerResponse,
        summary="Get Inventory Ledger Entry by ID",
    )
    def get_inventory_ledger(self, entry_id: str) -> InventoryLedgerResponse:
        """Get inventory ledger entry by ID."""
        entry = self.inventoryLedgerService.get_ledger_entry(entry_id)
        if not entry:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Ledger entry not found"
            )
        return InventoryLedgerResponse.model_validate(entry)
