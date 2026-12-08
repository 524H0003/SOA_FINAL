"""StockAdjustmentService implementing UC-024 version-locked variance adjustments."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.stock import Stock
from app.models.stock_adjustment import StockAdjustment
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.stocktake import Stocktake
from app.models.stocktake_status import StocktakeStatus
from app.models.warehouse import Warehouse
from app.schemas.stock.stock_adjustment_create_request import (
    StockAdjustmentCreateRequest,
)
from app.services.warehouse.warehouse_service import WarehouseService


class StockAdjustmentService:
    """Applies approved stock variances with optimistic locking and active-hold protection."""

    def __init__(self, db: Session) -> None:
        """Initialize StockAdjustmentService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def list_adjustments(self, branch_id: str | None = None) -> list[StockAdjustment]:
        """List non-deleted approved stock adjustments optionally filtered by branch."""
        query = self.db.query(StockAdjustment).filter(StockAdjustment.is_deleted.is_(False))
        if branch_id:
            warehouses = (
                self.db.query(Warehouse)
                .filter(
                    Warehouse.branch_id == branch_id,
                    Warehouse.is_active.is_(True),
                    Warehouse.is_deleted.is_(False),
                )
                .all()
            )
            warehouse_ids = [w.id for w in warehouses]
            if warehouse_ids:
                query = query.filter(StockAdjustment.warehouse_id.in_(warehouse_ids))
        return query.order_by(StockAdjustment.created_at.desc()).all()

    def create_adjustment(
        self,
        data: StockAdjustmentCreateRequest,
        *,
        approved_by: str,
    ) -> StockAdjustment:
        """Apply an approved variance checking expected_version and reserved_quantity (UC-024)."""
        warehouse = None
        if data.stocktake_id is not None:
            stocktake = (
                self.db.query(Stocktake)
                .filter(
                    Stocktake.id == data.stocktake_id,
                    Stocktake.is_deleted.is_(False),
                )
                .first()
            )
            if stocktake is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "STOCKTAKE_NOT_FOUND",
                        "message": "Referenced stocktake not found",
                    },
                )
            if stocktake.status != StocktakeStatus.CLOSED:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "STOCKTAKE_NOT_CLOSED",
                        "message": "Stocktake must be CLOSED before applying adjustments",
                    },
                )
            warehouse = (
                self.db.query(Warehouse).filter(Warehouse.id == stocktake.warehouse_id).first()
            )
            if warehouse is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "WAREHOUSE_NOT_FOUND",
                        "message": "Warehouse for stocktake not found",
                    },
                )

        if warehouse is None:
            warehouse = self.warehouse_service.get_default_for_branch(data.branch_id)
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
                detail={"code": "STOCK_NOT_FOUND", "message": "Stock record not found"},
            )
        if stock.version != data.expected_version:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCK_VERSION_CONFLICT",
                    "message": "Stock changed since stocktake snapshot; please recount",
                },
            )
        if data.counted_quantity < stock.reserved_quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "HOLD_CONFLICT",
                    "message": "Adjusted quantity cannot drop below active reserved_quantity",
                },
            )

        before = stock.quantity_on_hand
        diff = data.counted_quantity - before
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

        source_ledger = (
            self.db.query(StockLedger)
            .filter(
                StockLedger.warehouse_id == warehouse.id,
                StockLedger.ingredient_id == data.ingredient_id,
                StockLedger.change_type == StockLedgerType.INBOUND,
                StockLedger.is_deleted.is_(False),
            )
            .order_by(StockLedger.created_at.desc())
            .first()
        )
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
