"""InventoryLedgerService definition."""

from sqlalchemy.orm import Session

from app.models.inventory_ledger import InventoryLedger


class InventoryLedgerService:
    """Service for inventory ledger operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def get_ledger_entry(self, entry_id: str) -> InventoryLedger | None:
        """Get ledger entry by ID."""
        return self.db.query(InventoryLedger).filter(InventoryLedger.id == entry_id).first()

    def list_ledger_entries(
        self,
        warehouse_id: str | None = None,
        ingredient_id: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[InventoryLedger]:
        """List ledger entries with optional filters."""
        query = self.db.query(InventoryLedger)
        if warehouse_id:
            query = query.filter(InventoryLedger.warehouse_id == warehouse_id)
        if ingredient_id:
            query = query.filter(InventoryLedger.ingredient_id == ingredient_id)
        return query.order_by(InventoryLedger.created_at.desc()).offset(skip).limit(limit).all()
