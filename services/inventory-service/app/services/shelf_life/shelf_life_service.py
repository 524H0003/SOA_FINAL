"""ShelfLifeService implementing UC-038 Date label printing, disposal, and voiding."""

from datetime import UTC, datetime, time, timedelta

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.prep_template import PrepTemplate
from app.models.shelf_life_item_type import ShelfLifeItemType
from app.models.shelf_life_label import ShelfLifeLabel
from app.models.shelf_life_label_status import ShelfLifeLabelStatus
from app.models.shelf_life_rule import ShelfLifeRule
from app.models.stock import Stock
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.schemas.shelf_life.shelf_life_disposal_report_request import (
    ShelfLifeDisposalReportRequest,
)
from app.schemas.shelf_life.shelf_life_label_create_request import (
    ShelfLifeLabelCreateRequest,
)
from app.services.warehouse.warehouse_service import WarehouseService


class ShelfLifeService:
    """Manages thermal Date label lifecycle ACTIVE -> PENDING_DISPOSAL -> DISPOSED (UC-038)."""

    def __init__(self, db: Session) -> None:
        """Initialize ShelfLifeService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def _resolve_label_source(
        self,
        data: ShelfLifeLabelCreateRequest,
    ) -> tuple[str, int]:
        """Resolve (ingredient_id, shelf_life_hours) from rule_id or prep_template_id."""
        if data.label_type == ShelfLifeItemType.RAW_OPENED:
            if not data.rule_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "RULE_ID_REQUIRED",
                        "message": "rule_id required for RAW_OPENED",
                    },
                )
            rule = (
                self.db.query(ShelfLifeRule)
                .filter(
                    ShelfLifeRule.id == data.rule_id,
                    ShelfLifeRule.is_deleted.is_(False),
                )
                .first()
            )
            if rule is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "SHELF_LIFE_RULE_NOT_FOUND",
                        "message": "Rule not found",
                    },
                )
            return rule.ingredient_id, rule.shelf_life_hours

        if not data.prep_template_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "PREP_TEMPLATE_REQUIRED",
                    "message": "prep_template_id required for PREP_BATCH",
                },
            )
        template = (
            self.db.query(PrepTemplate)
            .filter(
                PrepTemplate.id == data.prep_template_id,
                PrepTemplate.is_deleted.is_(False),
            )
            .first()
        )
        if template is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "PREP_TEMPLATE_NOT_FOUND",
                    "message": "Prep template not found",
                },
            )
        if template.source_ingredient_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "PREP_TEMPLATE_INVALID",
                    "message": "Prep template missing source ingredient",
                },
            )
        return template.source_ingredient_id, template.prep_shelf_life_hours

    def create_label(
        self,
        data: ShelfLifeLabelCreateRequest,
        *,
        printed_by: str,
    ) -> ShelfLifeLabel:
        """Create an ACTIVE Date label computing effective_expiry = min(primary, secondary).

        Uses KITCHEN warehouse for kitchen operations (labels printed by KDS).
        """
        warehouse = self.warehouse_service.get_zone_warehouse(data.branch_id)
        ingredient_id, hours = self._resolve_label_source(data)
        prepared_at = data.prepared_at or datetime.now(UTC)
        if prepared_at.tzinfo is None:
            prepared_at = prepared_at.replace(tzinfo=UTC)
        secondary_expiry = prepared_at + timedelta(hours=hours)

        stock = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id == warehouse.id,
                Stock.ingredient_id == ingredient_id,
                Stock.is_deleted.is_(False),
            )
            .first()
        )
        effective_expiry = secondary_expiry
        if stock is not None and stock.primary_expiry_date is not None:
            primary_dt = datetime.combine(stock.primary_expiry_date, time(23, 59, 59), tzinfo=UTC)
            effective_expiry = min(primary_dt, secondary_expiry)

        label = ShelfLifeLabel(
            rule_id=data.rule_id,
            prep_template_id=data.prep_template_id,
            ingredient_id=ingredient_id,
            branch_id=data.branch_id,
            label_type=data.label_type,
            batch_qty_label=data.batch_qty_label,
            deduct_stock_qty=data.deduct_stock_qty,
            status=ShelfLifeLabelStatus.ACTIVE,
            printed_by=printed_by,
            prepared_at=prepared_at,
            effective_expiry_at=effective_expiry,
            is_deleted=False,
        )
        self.db.add(label)
        self.db.commit()
        self.db.refresh(label)
        return label

    def get_label_by_id(self, label_id: str) -> ShelfLifeLabel | None:
        """Return a non-deleted ShelfLifeLabel by UUID."""
        return (
            self.db.query(ShelfLifeLabel)
            .filter(ShelfLifeLabel.id == label_id, ShelfLifeLabel.is_deleted.is_(False))
            .first()
        )

    def report_disposal(
        self,
        label_id: str,
        data: ShelfLifeDisposalReportRequest,
    ) -> ShelfLifeLabel:
        """Transition label ACTIVE -> PENDING_DISPOSAL when kitchen flags expired batch."""
        label = self.get_label_by_id(label_id)
        if label is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "LABEL_NOT_FOUND",
                    "message": "Shelf life label not found",
                },
            )
        if label.status != ShelfLifeLabelStatus.ACTIVE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_LABEL_STATE",
                    "message": "Only ACTIVE labels can be reported for disposal",
                },
            )
        label.status = ShelfLifeLabelStatus.PENDING_DISPOSAL
        label.disposal_note = data.disposal_note
        label.reported_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(label)
        return label

    def _find_supplier_lineage(
        self,
        warehouse_id: str,
        ingredient_id: str,
    ) -> tuple[str | None, str | None]:
        """Look up supplier SKU and item name from recent inbound/transfer-in ledger."""
        source_ledger = (
            self.db.query(StockLedger)
            .filter(
                StockLedger.warehouse_id == warehouse_id,
                StockLedger.ingredient_id == ingredient_id,
                StockLedger.change_type.in_(
                    [StockLedgerType.INBOUND, StockLedgerType.TRANSFER_IN]
                ),
                StockLedger.supplier_sku.isnot(None),
                StockLedger.is_deleted.is_(False),
            )
            .order_by(StockLedger.created_at.desc())
            .first()
        )
        if source_ledger is None:
            return None, None
        return source_ledger.supplier_sku, source_ledger.supplier_item_name

    def approve_disposal(self, label_id: str, *, approved_by: str) -> ShelfLifeLabel:
        """Approve disposal (PENDING_DISPOSAL -> DISPOSED), deduct physical stock, write ledger.

        Uses KITCHEN warehouse for kitchen operations (labels printed by KDS).
        """
        label = self.get_label_by_id(label_id)
        if label is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "LABEL_NOT_FOUND",
                    "message": "Shelf life label not found",
                },
            )
        if label.status != ShelfLifeLabelStatus.PENDING_DISPOSAL:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_LABEL_STATE",
                    "message": "Label must be PENDING_DISPOSAL before approval",
                },
            )
        warehouse = self.warehouse_service.get_zone_warehouse(label.branch_id)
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
        supplier_sku, supplier_item_name = self._find_supplier_lineage(
            warehouse.id,
            label.ingredient_id,
        )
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
