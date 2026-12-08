"""ShelfLifeService managing batch labels, expiry tracking, and disposal (UC-038)."""

from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.shelf_life_label import ShelfLifeLabel
from app.models.shelf_life_label_status import ShelfLifeLabelStatus
from app.models.stock import Stock
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.warehouse import Warehouse
from app.schemas.shelf_life.shelf_life_label_create_request import ShelfLifeLabelCreateRequest
from app.schemas.shelf_life.shelf_life_label_dispose_request import ShelfLifeLabelDisposeRequest
from app.services.warehouse.warehouse_service import WarehouseService


class ShelfLifeService:
    """Batch label lifecycle with expiry monitoring and disposal approval."""

    def __init__(self, db: Session) -> None:
        """Initialize ShelfLifeService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def create_label(
        self,
        data: ShelfLifeLabelCreateRequest,
        *,
        created_by: str,
    ) -> ShelfLifeLabel:
        """Create a new shelf life label for a received batch."""
        warehouse = self.warehouse_service.get_by_id(data.warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )
        label = ShelfLifeLabel(
            warehouse_id=warehouse.id,
            ingredient_id=data.ingredient_id,
            lot_no=data.lot_no,
            expiry_date=data.expiry_date,
            received_qty=data.received_qty,
            unit=data.unit,
            deduct_stock_qty=data.deduct_stock_qty,
            disposal_note=data.disposal_note,
            status=ShelfLifeLabelStatus.PENDING,
            created_by=created_by,
            is_deleted=False,
        )
        self.db.add(label)
        self.db.commit()
        self.db.refresh(label)
        return label

    def get_label_by_id(self, label_id: str) -> ShelfLifeLabel | None:
        """Return a non-deleted shelf life label by UUID."""
        return (
            self.db.query(ShelfLifeLabel)
            .filter(ShelfLifeLabel.id == label_id, ShelfLifeLabel.is_deleted.is_(False))
            .first()
        )

    def list_labels(
        self,
        *,
        warehouse_id: str | None = None,
        ingredient_id: str | None = None,
        status: ShelfLifeLabelStatus | None = None,
    ) -> list[ShelfLifeLabel]:
        """List labels with optional filters."""
        query = self.db.query(ShelfLifeLabel).filter(ShelfLifeLabel.is_deleted.is_(False))
        if warehouse_id:
            query = query.filter(ShelfLifeLabel.warehouse_id == warehouse_id)
        if ingredient_id:
            query = query.filter(ShelfLifeLabel.ingredient_id == ingredient_id)
        if status:
            query = query.filter(ShelfLifeLabel.status == status)
        return query.order_by(ShelfLifeLabel.created_at.desc()).all()

    def approve_disposal(
        self,
        label_id: str,
        data: ShelfLifeLabelDisposeRequest,
        *,
        approved_by: str,
    ) -> ShelfLifeLabel:
        """Approve disposal of expired batch, deduct stock, and create ledger entry."""
        label = self.get_label_by_id(label_id)
        if label is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "LABEL_NOT_FOUND",
                    "message": "Shelf life label not found",
                },
            )
        if label.status != ShelfLifeLabelStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "LABEL_NOT_PENDING",
                    "message": "Only PENDING labels can be approved for disposal",
                },
            )

        warehouse = self.warehouse_service.get_by_id(label.warehouse_id)
        stock = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id == warehouse.id,
                Stock.ingredient_id == label.ingredient_id,
                Stock.is_deleted.is_(False),
            )
            .first()
        )
        if (
            stock is None
            or (stock.quantity_on_hand - stock.reserved_quantity) < label.deduct_stock_qty
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INSUFFICIENT_AVAILABLE_STOCK",
                    "message": "Disposal quantity exceeds available stock",
                },
            )
        before = stock.quantity_on_hand
        stock.quantity_on_hand = before - label.deduct_stock_qty
        stock.version += 1

        # Find supplier_sku and supplier_item_name from latest INBOUND ledger entry
        source_ledger = self.db.query(StockLedger).filter(
            StockLedger.warehouse_id == warehouse.id,
            StockLedger.ingredient_id == label.ingredient_id,
            StockLedger.change_type == StockLedgerType.INBOUND,
            StockLedger.is_deleted.is_(False),
        ).order_by(StockLedger.created_at.desc()).first()

        supplier_sku = source_ledger.supplier_sku if source_ledger else None
        supplier_item_name = source_ledger.supplier_item_name if source_ledger else None

        self.db.add(
            StockLedger(
                stock_id=stock.id,
                warehouse_id=warehouse.id,
                ingredient_id=label.ingredient_id,
                change_type=StockLedgerType.SHELF_LIFE_DISPOSAL,
                quantity_change=-label.deduct_stock_qty,
                balance_before=before,
                balance_after=stock.quantity_on_hand,
                reference_type="SHELF_LIFE_LABEL",
                reference_id=label.id,
                actor_id=approved_by,
                reason=label.disposal_note or "Approved expired batch disposal",
                supplier_sku=supplier_sku,
                supplier_item_name=supplier_item_name,
                is_deleted=False,
            )
        )
        label.status = ShelfLifeLabelStatus.DISPOSED
        label.disposed_by = approved_by
        label.disposed_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(label)
        return label

    def void_label(self, label_id: str) -> None:
        """Void a misprinted label before approval without changing stock (UC-038 AF 4a)."""
        label = self.get_label_by_id(label_id)
        if label is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "LABEL_NOT_FOUND",
                    "message": "Shelf life label not found",
                },
            )
        if label.status == ShelfLifeLabelStatus.DISPOSED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "LABEL_ALREADY_DISPOSED",
                    "message": "Cannot void disposed label",
                },
            )
        label.status = ShelfLifeLabelStatus.VOIDED
        label.is_deleted = True
        self.db.commit()
