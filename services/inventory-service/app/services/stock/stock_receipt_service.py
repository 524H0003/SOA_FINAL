"""StockReceiptService definition."""

from sqlalchemy.orm import Session

from app.models.inventory import Inventory
from app.models.inventory_ledger import InventoryLedger
from app.models.stock_receipt import StockReceipt
from app.schemas.stock.stock_receipt_create_request import StockReceiptCreateRequest


class StockReceiptService:
    """Service for stock receipt operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stock_receipt(self, request: StockReceiptCreateRequest) -> StockReceipt:
        """Create a new stock receipt and update inventory."""
        # Create receipt
        receipt = StockReceipt(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            document_number=request.document_number,
            supplier_name=request.supplier_name,
            lot_number=request.lot_number,
            quantity_received=request.quantity_received,
            unit=request.unit,
            unit_cost=request.unit_cost,
            notes=request.notes,
        )
        self.db.add(receipt)
        self.db.flush()  # Flush to get receipt.id

        # Update inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if not inventory:
            inventory = Inventory(
                warehouse_id=request.warehouse_id,
                ingredient_id=request.ingredient_id,
                quantity=request.quantity_received,
                unit=request.unit,
            )
            self.db.add(inventory)
        else:
            inventory.quantity += request.quantity_received

        # Create ledger entry
        quantity_before = inventory.quantity - request.quantity_received
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="receipt",
            reference_type="stock_receipt",
            reference_id=receipt.id,
            quantity_change=request.quantity_received,
            quantity_before=quantity_before,
            quantity_after=inventory.quantity,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(receipt)
        return receipt

    def get_stock_receipt(self, receipt_id: str) -> StockReceipt | None:
        """Get stock receipt by ID."""
        return self.db.query(StockReceipt).filter(StockReceipt.id == receipt_id).first()

    def list_stock_receipts(self, skip: int = 0, limit: int = 100) -> list[StockReceipt]:
        """List all stock receipts with pagination."""
        return self.db.query(StockReceipt).offset(skip).limit(limit).all()
