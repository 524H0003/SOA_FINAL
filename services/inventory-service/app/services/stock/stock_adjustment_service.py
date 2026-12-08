"""StockAdjustmentService for post-stocktake corrections (UC-040)."""

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.stock import Stock
from app.models.stock_adjustment import StockAdjustment
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.stocktake import Stocktake
from app.models.warehouse import Warehouse
from app.schemas.stock.stock_adjustment_create_request import StockAdjustmentCreateRequest
from app.services.warehouse.warehouse_service import WarehouseService


class StockAdjustmentService:
    """Approved quantity adjustments after stocktake with ledger audit trail."""

    def __init__(self, db: Session) -> None:
        """Initialize StockAdjustmentService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def create_adjustment(
        self,
        data: StockAdjustmentCreateRequest,
        *,
        approved_by: str,
    ) -> StockAdjustment:
        """Create an approved stock adjustment and corresponding ledger entry."""
        warehouse = self.warehouse_service.get_by_id(data.warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )

        stock = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id == warehouse.id,
                Stock.ingredient_id == data.ingredient_id,
                Stock.is_deleted.is_(False),
            )
            .first()
        )
        if stock is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCK_NOT_FOUND",
                    "message": "Stock record not found for this ingredient in warehouse",
                },
            )

        diff = data.counted_quantity - stock.quantity_on_hand
        if diff == Decimal("0"):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "NO_ADJUSTMENT_NEEDED",
                    "message": "Counted quantity matches current stock; no adjustment required",
                },
            )

        before = stock.quantity_on_hand
        stock.quantity_on_hand = data.counted_quantity
        stock.version += 1

        adjustment = StockAdjustment(
            stocktake_id=data.stocktake_id,
            warehouse_id=warehouse.id,
            ingredient_id=data.ingredient_id,
            counted_quantity=data.counted_quantity,
            difference=diff,
            approval_ref=data.approval_ref,
            approved_by=approved_by,
            reason=data.reason,
            is_deleted=False,
        )
        self.db.add(adjustment)
        self.db.flush()

        # Find supplier_sku and supplier_item_name from latest INBOUND ledger entry
        source_ledger = self.db.query(StockLedger).filter(
            StockLedger.warehouse_id == warehouse.id,
            StockLedger.ingredient_id == data.ingredient_id,
            StockLedger.change_type == StockLedgerType.INBOUND,
            StockLedger.is_deleted.is_(False),
        ).order_by(StockLedger.created_at.desc()).first()

        supplier_sku = source_ledger.supplier_sku if source_ledger else None
        supplier_item_name = source_ledger.supplier_item_name if source_ledger else None

        self.db.add(
            StockLedger(
                stock_id=stock.id,
                warehouse_id=warehouse.id,
                ingredient_id=data.ingredient_id,
                change_type=StockLedgerType.ADJUSTMENT,
                quantity_change=diff,
                balance_before=before,
                balance_after=stock.quantity_on_hand,
                reference_type="STOCK_ADJUSTMENT",
                reference_id=adjustment.id,
                actor_id=approved_by,
                reason=f"[{data.approval_ref}] {data.reason}",
                supplier_sku=supplier_sku,
                supplier_item_name=supplier_item_name,
                is_deleted=False,
            )
        )
        self.db.commit()
        self.db.refresh(adjustment)
        return adjustment
