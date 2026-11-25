"""StockAdjustmentService definition."""

from sqlalchemy.orm import Session

from app.models.inventory import Inventory
from app.models.inventory_ledger import InventoryLedger
from app.models.stock_adjustment import StockAdjustment
from app.schemas.stock.stock_adjustment_create_request import StockAdjustmentCreateRequest


class StockAdjustmentService:
    """Service for stock adjustment operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stock_adjustment(self, request: StockAdjustmentCreateRequest) -> StockAdjustment:
        """Create a new stock adjustment and update inventory."""
        # Create adjustment
        adjustment = StockAdjustment(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            stocktake_id=request.stocktake_id,
            quantity_before=request.quantity_before,
            quantity_after=request.quantity_after,
            adjustment_quantity=request.adjustment_quantity,
            unit=request.unit,
            reason=request.reason,
            notes=request.notes,
        )
        self.db.add(adjustment)
        self.db.flush()  # Flush to get adjustment.id

        # Update inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if inventory:
            inventory.quantity = request.quantity_after
        else:
            inventory = Inventory(
                warehouse_id=request.warehouse_id,
                ingredient_id=request.ingredient_id,
                quantity=request.quantity_after,
                unit=request.unit,
            )
            self.db.add(inventory)

        # Create ledger entry
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="adjustment",
            reference_type="stock_adjustment",
            reference_id=adjustment.id,
            quantity_change=request.adjustment_quantity,
            quantity_before=request.quantity_before,
            quantity_after=request.quantity_after,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(adjustment)
        return adjustment

    def get_stock_adjustment(self, adjustment_id: str) -> StockAdjustment | None:
        """Get stock adjustment by ID."""
        return self.db.query(StockAdjustment).filter(StockAdjustment.id == adjustment_id).first()

    def list_stock_adjustments(self, skip: int = 0, limit: int = 100) -> list[StockAdjustment]:
        """List all stock adjustments with pagination."""
        return self.db.query(StockAdjustment).offset(skip).limit(limit).all()
