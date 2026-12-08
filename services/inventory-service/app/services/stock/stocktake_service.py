"""StocktakeService implementing UC-023 snapshot, count, and two-stream end-of-day close."""

from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.hold_status import HoldStatus
from app.models.ingredient import Ingredient
from app.models.shrinkage_reset_audit_log import ShrinkageResetAuditLog
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.models.stocktake import Stocktake
from app.models.stocktake_status import StocktakeStatus
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.models.waste_disposal import WasteDisposal
from app.schemas.stock.stocktake_close_request import StocktakeCloseRequest
from app.schemas.stock.stocktake_counts_request import StocktakeCountsRequest
from app.schemas.stock.stocktake_create_request import StocktakeCreateRequest
from app.services.recipe.recipe_service import convert_quantity
from app.services.warehouse.warehouse_service import WarehouseService


def _utc_date(dt: datetime) -> date:
    """Normalize naive/aware datetimes to a UTC calendar date."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC).date()
    return dt.astimezone(UTC).date()


class StocktakeService:
    """Manages warehouse stocktakes and end-of-day physical reconciliation (UC-023)."""

    def __init__(self, db: Session) -> None:
        """Initialize StocktakeService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def get_by_id(self, stocktake_id: str) -> Stocktake | None:
        """Return a non-deleted stocktake session by UUID."""
        return (
            self.db.query(Stocktake)
            .filter(Stocktake.id == stocktake_id, Stocktake.is_deleted.is_(False))
            .first()
        )

    def list_stocktakes(
        self,
        branch_id: str | None = None,
        warehouse_type: WarehouseType | None = None,
    ) -> list[Stocktake]:
        """List stocktake history records optionally filtered by branch and warehouse type."""
        query = self.db.query(Stocktake).filter(
            Stocktake.is_deleted.is_(False),
            (Stocktake.status == StocktakeStatus.CLOSED) | (Stocktake.total_items > 0),
        )
        if branch_id:
            if warehouse_type:
                warehouse = (
                    self.db.query(Warehouse)
                    .filter(
                        Warehouse.branch_id == branch_id,
                        Warehouse.warehouse_type == warehouse_type,
                        Warehouse.is_active.is_(True),
                        Warehouse.is_deleted.is_(False),
                    )
                    .first()
                )
                if warehouse is None:
                    raise ValueError(
                        f"{warehouse_type.value} warehouse not found for branch '{branch_id}'"
                    )
            else:
                warehouse = self.warehouse_service.get_default_for_branch(branch_id)
            query = query.filter(Stocktake.warehouse_id == warehouse.id)
        return query.order_by(Stocktake.closed_at.desc()).all()

    def create_stocktake(self, data: StocktakeCreateRequest, *, counted_by: str) -> Stocktake:
        """Open a stocktake session and snapshot current book quantities and versions.

        If warehouse_type is provided, creates stocktake for that specific
        warehouse type (MAIN or KITCHEN). Otherwise, uses the default
        warehouse for the branch.
        """
        if data.warehouse_type:
            warehouse = (
                self.db.query(Warehouse)
                .filter(
                    Warehouse.branch_id == data.branch_id,
                    Warehouse.warehouse_type == data.warehouse_type,
                    Warehouse.is_active.is_(True),
                    Warehouse.is_deleted.is_(False),
                )
                .first()
            )
            if warehouse is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "WAREHOUSE_NOT_FOUND",
                        "message": f"{data.warehouse_type.value} warehouse not found for branch",
                    },
                )
        else:
            warehouse = self.warehouse_service.get_default_for_branch(data.branch_id)

        stocks = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id == warehouse.id,
                Stock.is_deleted.is_(False),
            )
            .all()
        )
        snapshot = []
        for stock in stocks:
            snapshot.append(
                {
                    "ingredient_id": str(stock.ingredient_id),
                    "book_quantity": str(stock.quantity_on_hand),
                    "quantity_on_hand": str(stock.quantity_on_hand),
                    "reserved_quantity": str(stock.reserved_quantity),
                    "version": stock.version,
                }
            )
        session = Stocktake(
            warehouse_id=warehouse.id,
            counted_by=counted_by,
            snapshot_json=snapshot,
            counts_json=[],
            status=StocktakeStatus.OPEN,
            total_items=len(snapshot),
            discrepancy_count=0,
            is_deleted=False,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def record_counts(self, stocktake_id: str, data: StocktakeCountsRequest, *, counted_by: str) -> Stocktake:
        """Record physical counts for a stocktake session."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCKTAKE_NOT_FOUND",
                    "message": "Stocktake not found",
                },
            )
        if session.status != StocktakeStatus.OPEN:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_CLOSED",
                    "message": "Cannot record counts on closed stocktake",
                },
            )
        counts = []
        for item in data.counts:
            counts.append(
                {
                    "ingredient_id": str(item.ingredient_id),
                    "counted_quantity": str(item.counted_quantity),
                    "manual_loss_quantity": str(item.manual_loss_quantity or "0"),
                }
            )
        session.counts_json = counts
        session.counted_by = counted_by
        self._update_shrinkage_metrics(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def _update_shrinkage_metrics(self, session: Stocktake) -> None:
        """Compute monetary shrinkage variance in VND and evaluate threshold alert."""
        ing_ids = [str(line["ingredient_id"]) for line in session.counts_json]
        cost_by_id: dict[str, Decimal] = {}
        if ing_ids:
            rows = self.db.query(Ingredient).filter(Ingredient.id.in_(ing_ids)).all()
            cost_by_id = {row.id: row.unit_cost for row in rows}
        total_value = Decimal("0.00")
        for line in session.counts_json:
            variance = Decimal(str(line.get("variance", "0")))
            manual_loss = Decimal(str(line.get("manual_loss_quantity", "0")))
            loss_qty = max(Decimal("0"), -variance, manual_loss)
            unit_cost = cost_by_id.get(str(line["ingredient_id"]), Decimal("0"))
            total_value += loss_qty * unit_cost
        session.shrinkage_value = total_value.quantize(Decimal("0.01"))
        session.shrinkage_alert_triggered = (
            session.shrinkage_value >= session.shrinkage_alert_threshold
        )

    def _branch_warehouse_ids(self, warehouse_id: str) -> list[str]:
        """Return all non-deleted warehouse IDs in the same branch as warehouse_id."""
        warehouse = self.db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
        if warehouse is None:
            return [warehouse_id]
        rows = (
            self.db.query(Warehouse.id)
            .filter(
                Warehouse.branch_id == warehouse.branch_id,
                Warehouse.is_deleted.is_(False),
            )
            .all()
        )
        return [row[0] for row in rows] or [warehouse_id]

    def pull_receipts(self, stocktake_id: str) -> Stocktake:
        """Aggregate same-day inbound StockReceipts / PO deliveries across the branch."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "STOCKTAKE_NOT_FOUND", "message": "Stocktake not found"},
            )
        target_day = _utc_date(session.counted_at)
        wh_ids = self._branch_warehouse_ids(session.warehouse_id)
        receipts = (
            self.db.query(StockReceipt)
            .filter(
                StockReceipt.warehouse_id.in_(wh_ids),
                StockReceipt.is_deleted.is_(False),
            )
            .all()
        )
        today_receipt_ids = [r.id for r in receipts if _utc_date(r.received_at) == target_day]
        totals: dict[str, Decimal] = {}
        units: dict[str, str] = {}
        if today_receipt_ids:
            lines = (
                self.db.query(StockReceiptLine)
                .filter(
                    StockReceiptLine.receipt_id.in_(today_receipt_ids),
                    StockReceiptLine.is_deleted.is_(False),
                )
                .all()
            )
            ings = {
                i.id: i
                for i in self.db.query(Ingredient)
                .filter(Ingredient.id.in_({line.ingredient_id for line in lines}))
                .all()
            }
            for line in lines:
                ing = ings.get(line.ingredient_id)
                target_unit = ing.unit if ing is not None else line.unit
                qty = (
                    convert_quantity(line.received_qty, line.unit, target_unit)
                    if ing is not None
                    else line.received_qty
                )
                totals[line.ingredient_id] = totals.get(line.ingredient_id, Decimal("0")) + qty
                units[line.ingredient_id] = target_unit
        session.pulled_receipts_json = [
            {
                "ingredient_id": ing_id,
                "receipt_qty": str(qty),
                "unit": units.get(ing_id, ""),
            }
            for ing_id, qty in sorted(totals.items())
        ]
        self.db.commit()
        self.db.refresh(session)
        return session

    def pull_exports(self, stocktake_id: str) -> Stocktake:
        """Aggregate same-day BOM consumed holds + waste disposals across the branch."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "STOCKTAKE_NOT_FOUND", "message": "Stocktake not found"},
            )
        target_day = _utc_date(session.counted_at)
        wh_ids = self._branch_warehouse_ids(session.warehouse_id)
        bom_totals: dict[str, Decimal] = {}
        holds = (
            self.db.query(StockHold)
            .filter(
                StockHold.warehouse_id.in_(wh_ids),
                StockHold.status == HoldStatus.CONSUMED,
                StockHold.is_deleted.is_(False),
            )
            .all()
        )
        for hold in holds:
            stamp = hold.consumed_at or hold.created_at
            if _utc_date(stamp) == target_day:
                bom_totals[hold.ingredient_id] = (
                    bom_totals.get(hold.ingredient_id, Decimal("0")) + hold.quantity
                )
        waste_totals: dict[str, Decimal] = {}
        disposals = (
            self.db.query(WasteDisposal).filter(WasteDisposal.warehouse_id.in_(wh_ids)).all()
        )
        for waste in disposals:
            if _utc_date(waste.created_at) == target_day:
                waste_totals[waste.ingredient_id] = (
                    waste_totals.get(waste.ingredient_id, Decimal("0")) + waste.quantity
                )
        all_ings = sorted(set(bom_totals) | set(waste_totals))
        ing_units: dict[str, str] = {}
        if all_ings:
            ing_units = {
                row.id: row.unit
                for row in self.db.query(Ingredient).filter(Ingredient.id.in_(all_ings)).all()
            }
        session.pulled_exports_json = [
            {
                "ingredient_id": ing_id,
                "bom_consumed_qty": str(bom_totals.get(ing_id, Decimal("0"))),
                "waste_qty": str(waste_totals.get(ing_id, Decimal("0"))),
                "total_export_qty": str(
                    bom_totals.get(ing_id, Decimal("0")) + waste_totals.get(ing_id, Decimal("0"))
                ),
                "unit": ing_units.get(ing_id, ""),
            }
            for ing_id in all_ings
        ]
        self.db.commit()
        self.db.refresh(session)
        return session

    def reset_shrinkage(
        self,
        stocktake_id: str,
        reason: str,
        *,
        actor_id: str,
    ) -> Stocktake:
        """Reset computed stocktake shrinkage to 0 while recording an immutable audit log."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "STOCKTAKE_NOT_FOUND", "message": "Stocktake not found"},
            )
        audit = ShrinkageResetAuditLog(
            stocktake_id=session.id,
            warehouse_id=session.warehouse_id,
            previous_shrinkage_value=session.shrinkage_value,
            reason=reason.strip(),
            reset_by=actor_id,
            reset_at=datetime.now(UTC),
        )
        session.shrinkage_value = Decimal("0.00")
        session.shrinkage_alert_triggered = False
        self.db.add(audit)
        self.db.commit()
        self.db.refresh(session)
        return session

    def list_shrinkage_audits(self, stocktake_id: str) -> list[ShrinkageResetAuditLog]:
        """List shrinkage reset audit history entries for a stocktake."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "STOCKTAKE_NOT_FOUND", "message": "Stocktake not found"},
            )
        return (
            self.db.query(ShrinkageResetAuditLog)
            .filter(ShrinkageResetAuditLog.stocktake_id == stocktake_id)
            .order_by(ShrinkageResetAuditLog.reset_at.desc())
            .all()
        )

    def _reconcile_consumed_holds(self, session: Stocktake, *, closed_by: str) -> int:
        """Clear reserved qty for CONSUMED BOM holds (physical already deducted at consume time)."""
        consumed_holds = (
            self.db.query(StockHold)
            .filter(
                StockHold.warehouse_id == session.warehouse_id,
                StockHold.status == HoldStatus.CONSUMED,
                StockHold.is_deleted.is_(False),
            )
            .all()
        )
        totals: dict[str, Decimal] = {}
        for hold in consumed_holds:
            totals[hold.stock_id] = totals.get(hold.stock_id, Decimal("0")) + hold.quantity

        for stock_id, total_qty in totals.items():
            stock = self.db.query(Stock).filter(Stock.id == stock_id).first()
            if stock is None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "STOCK_NOT_FOUND",
                        "message": "Stock record not found for consumed hold",
                    },
                )
            # Physical stock (quantity_on_hand) was already deducted when hold was consumed.
            # Here we only clear any remaining reserved_quantity and create ledger entry.
            before = stock.quantity_on_hand
            stock.reserved_quantity = max(Decimal("0"), stock.reserved_quantity - total_qty)
            stock.version += 1

            # Find supplier_sku and supplier_item_name from latest INBOUND ledger entry
            source_ledger = self.db.query(StockLedger).filter(
                StockLedger.warehouse_id == stock.warehouse_id,
                StockLedger.ingredient_id == stock.ingredient_id,
                StockLedger.change_type == StockLedgerType.INBOUND,
                StockLedger.is_deleted.is_(False),
            ).order_by(StockLedger.created_at.desc()).first()

            supplier_sku = source_ledger.supplier_sku if source_ledger else None
            supplier_item_name = source_ledger.supplier_item_name if source_ledger else None

            self.db.add(
                StockLedger(
                    stock_id=stock.id,
                    warehouse_id=stock.warehouse_id,
                    ingredient_id=stock.ingredient_id,
                    change_type=StockLedgerType.CONSUME_CONFIRM,
                    quantity_change=-total_qty,
                    balance_before=before,
                    balance_after=stock.quantity_on_hand,
                    reference_type="STOCKTAKE_CLOSE",
                    reference_id=session.id,
                    actor_id=closed_by,
                    reason="End-of-day BOM consumed hold settlement",
                    supplier_sku=supplier_sku,
                    supplier_item_name=supplier_item_name,
                    is_deleted=False,
                )
            )
        for hold in consumed_holds:
            hold.is_deleted = True
        return len(consumed_holds)

    def _apply_manual_losses(self, session: Stocktake, *, closed_by: str) -> None:
        """Deduct indirect manual losses recorded during stocktake counting."""
        for line in session.counts_json:
            loss_qty = Decimal(str(line.get("manual_loss_quantity", "0")))
            if loss_qty <= Decimal("0"):
                continue
            ing_id = str(line["ingredient_id"])
            stock = (
                self.db.query(Stock)
                .filter(
                    Stock.warehouse_id == session.warehouse_id,
                    Stock.ingredient_id == ing_id,
                    Stock.is_deleted.is_(False),
                )
                .first()
            )
            if stock is None or (stock.quantity_on_hand - stock.reserved_quantity) < loss_qty:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "INSUFFICIENT_AVAILABLE_FOR_LOSS",
                        "message": "Manual loss exceeds available stock",
                    },
                )
            before = stock.quantity_on_hand
            stock.quantity_on_hand = before - loss_qty
            stock.version += 1

            # Find supplier_sku and supplier_item_name from latest INBOUND ledger entry
            source_ledger = self.db.query(StockLedger).filter(
                StockLedger.warehouse_id == stock.warehouse_id,
                StockLedger.ingredient_id == ing_id,
                StockLedger.change_type == StockLedgerType.INBOUND,
                StockLedger.is_deleted.is_(False),
            ).order_by(StockLedger.created_at.desc()).first()

            supplier_sku = source_ledger.supplier_sku if source_ledger else None
            supplier_item_name = source_ledger.supplier_item_name if source_ledger else None

            self.db.add(
                StockLedger(
                    stock_id=stock.id,
                    warehouse_id=stock.warehouse_id,
                    ingredient_id=ing_id,
                    change_type=StockLedgerType.MANUAL_LOSS,
                    quantity_change=-loss_qty,
                    balance_before=before,
                    balance_after=stock.quantity_on_hand,
                    reference_type="STOCKTAKE_CLOSE",
                    reference_id=session.id,
                    actor_id=closed_by,
                    reason="End-of-day indirect ingredient manual loss",
                    supplier_sku=supplier_sku,
                    supplier_item_name=supplier_item_name,
                    is_deleted=False,
                )
            )

    def close_stocktake(
        self,
        stocktake_id: str,
        data: StocktakeCloseRequest,
        *,
        closed_by: str,
    ) -> Stocktake:
        """Close stocktake, settle consumed BOM holds & manual losses, emit StockReconciled."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCKTAKE_NOT_FOUND",
                    "message": "Stocktake not found",
                },
            )
        if session.status != StocktakeStatus.OPEN:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_CLOSED",
                    "message": "Stocktake is already closed",
                },
            )
        settled_holds = self._reconcile_consumed_holds(session, closed_by=closed_by)
        self._apply_manual_losses(session, closed_by=closed_by)
        self._update_shrinkage_metrics(session)

        session.status = StocktakeStatus.CLOSED
        session.closed_by = closed_by
        session.closed_at = datetime.now(UTC)
        if data.summary is not None:
            session.summary = data.summary
        self.db.add(
            EventOutbox(
                aggregate_type="Stocktake",
                aggregate_id=session.id,
                event_type="StockReconciled",
                producer="inventory-service",
                payload={
                    "stocktake_id": session.id,
                    "warehouse_id": session.warehouse_id,
                    "settled_holds": settled_holds,
                    "discrepancy_count": session.discrepancy_count,
                },
            )
        )
        self.db.commit()
        self.db.refresh(session)
        return session

    def _update_shrinkage_metrics(self, session: Stocktake) -> None:
        """Update shrinkage metrics based on stocktake results."""
        from app.models.ingredient import Ingredient
        
        total_shrinkage = Decimal("0.00")
        for count_item in session.counts_json:
            ing_id = str(count_item["ingredient_id"])
            counted_qty = Decimal(str(count_item["counted_quantity"]))
            manual_loss = Decimal(str(count_item.get("manual_loss_quantity", "0")))
            
            # Find book quantity from snapshot
            book_qty = Decimal("0.00")
            for snap in session.snapshot_json:
                if str(snap.get("ingredient_id")) == ing_id:
                    book_qty = Decimal(str(snap.get("book_quantity", snap.get("quantity_on_hand", "0"))))
                    break
            
            # Variance = book - counted - manual_loss
            variance = book_qty - counted_qty - manual_loss
            if variance > Decimal("0"):
                # Get ingredient unit_cost
                ingredient = self.db.query(Ingredient).filter(Ingredient.id == ing_id).first()
                if ingredient:
                    total_shrinkage += variance * ingredient.unit_cost
        
        session.shrinkage_value = total_shrinkage
        session.shrinkage_alert_triggered = total_shrinkage >= session.shrinkage_alert_threshold
        session.discrepancy_count = len([c for c in session.counts_json if Decimal(str(c.get("counted_quantity", "0"))) != Decimal(str(c.get("book_quantity", "0")))])

    def pull_receipts(self, stocktake_id: str) -> Stocktake:
        """Pull same-day receipts into stocktake session."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCKTAKE_NOT_FOUND",
                    "message": "Stocktake not found",
                },
            )
        if session.status != StocktakeStatus.OPEN:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_CLOSED",
                    "message": "Cannot pull receipts on closed stocktake",
                },
            )
        # Get same-day receipts for this warehouse
        today = date.today()
        receipts = (
            self.db.query(StockReceipt)
            .filter(
                StockReceipt.warehouse_id == session.warehouse_id,
                StockReceipt.received_at >= today,
                StockReceipt.received_at < today + timedelta(days=1),
                StockReceipt.is_deleted.is_(False),
            )
            .all()
        )
        pulled = []
        for receipt in receipts:
            lines = (
                self.db.query(StockReceiptLine)
                .filter(
                    StockReceiptLine.receipt_id == receipt.id,
                    StockReceiptLine.is_deleted.is_(False),
                )
                .all()
            )
            for line in lines:
                pulled.append(
                    {
                        "receipt_id": str(receipt.id),
                        "document_no": receipt.document_no,
                        "ingredient_id": str(line.ingredient_id),
                        "lot_no": line.lot_no,
                        "expiry_date": line.expiry_date.isoformat() if line.expiry_date else None,
                        "received_qty": str(line.received_qty),
                        "unit": line.unit,
                        "supplier_sku": line.supplier_sku,
                        "supplier_item_name": line.supplier_item_name,
                    }
                )
        session.pulled_receipts_json = pulled
        self.db.commit()
        self.db.refresh(session)
        return session

    def pull_exports(self, stocktake_id: str) -> Stocktake:
        """Pull same-day BOM sales and waste disposals into stocktake session."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCKTAKE_NOT_FOUND",
                    "message": "Stocktake not found",
                },
            )
        if session.status != StocktakeStatus.OPEN:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_CLOSED",
                    "message": "Cannot pull exports on closed stocktake",
                },
            )
        # Get same-day waste disposals for this warehouse
        today = date.today()
        waste_disposals = (
            self.db.query(WasteDisposal)
            .filter(
                WasteDisposal.warehouse_id == session.warehouse_id,
                WasteDisposal.created_at >= today,
                WasteDisposal.created_at < today + timedelta(days=1),
            )
            .all()
        )
        pulled = []
        for waste in waste_disposals:
            pulled.append(
                {
                    "waste_disposal_id": str(waste.id),
                    "ingredient_id": str(waste.ingredient_id),
                    "quantity": str(waste.quantity),
                    "reason_category": waste.reason_category,
                    "reason_detail": waste.reason_detail,
                }
            )
        session.pulled_exports_json = pulled
        self.db.commit()
        self.db.refresh(session)
        return session

    def reset_shrinkage(self, stocktake_id: str, reason: str, *, actor_id: str) -> Stocktake:
        """Reset shrinkage value to zero with audit trail."""
        session = self.get_by_id(stocktake_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCKTAKE_NOT_FOUND",
                    "message": "Stocktake not found",
                },
            )
        if session.status != StocktakeStatus.CLOSED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_NOT_CLOSED",
                    "message": "Can only reset shrinkage on closed stocktake",
                },
            )
        previous_value = session.shrinkage_value
        session.shrinkage_value = Decimal("0.00")
        session.shrinkage_alert_triggered = False
        
        # Create audit log
        self.db.add(
            ShrinkageResetAuditLog(
                stocktake_id=session.id,
                warehouse_id=session.warehouse_id,
                previous_shrinkage_value=previous_value,
                reason=reason,
                reset_by=actor_id,
            )
        )
        self.db.commit()
        self.db.refresh(session)
        return session

    def list_shrinkage_audits(self, stocktake_id: str) -> list[ShrinkageResetAuditLog]:
        """List shrinkage reset audit logs for a stocktake."""
        return (
            self.db.query(ShrinkageResetAuditLog)
            .filter(ShrinkageResetAuditLog.stocktake_id == stocktake_id)
            .order_by(ShrinkageResetAuditLog.reset_at.desc())
            .all()
        )
