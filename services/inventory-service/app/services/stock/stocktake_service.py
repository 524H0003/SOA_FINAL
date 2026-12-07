"""StocktakeService implementing UC-023 snapshot, count, and two-stream end-of-day close."""

from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.stocktake import Stocktake
from app.models.stocktake_status import StocktakeStatus
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.schemas.stock.stocktake_close_request import StocktakeCloseRequest
from app.schemas.stock.stocktake_counts_request import StocktakeCountsRequest
from app.schemas.stock.stocktake_create_request import StocktakeCreateRequest
from app.services.warehouse.warehouse_service import WarehouseService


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
                        "message": (
                            f"{data.warehouse_type.value} warehouse not found "
                            f"for branch '{data.branch_id}'"
                        ),
                    },
                )
        else:
            warehouse = self.warehouse_service.get_default_for_branch(data.branch_id)

        stocks = (
            self.db.query(Stock)
            .filter(Stock.warehouse_id == warehouse.id, Stock.is_deleted.is_(False))
            .all()
        )
        if not stocks:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCKTAKE_EMPTY_SNAPSHOT",
                    "message": "Cannot start a stocktake without stock items",
                },
            )
        snapshot: list[dict[str, object]] = [
            {
                "stock_id": s.id,
                "ingredient_id": s.ingredient_id,
                "book_quantity": str(s.quantity_on_hand),
                "reserved_quantity": str(s.reserved_quantity),
                "version": s.version,
            }
            for s in stocks
        ]
        session = Stocktake(
            warehouse_id=warehouse.id,
            counted_by=counted_by,
            counted_at=datetime.now(UTC),
            total_items=len(snapshot),
            discrepancy_count=0,
            summary=data.summary,
            snapshot_json=snapshot,
            counts_json=[],
            status=StocktakeStatus.OPEN,
            is_deleted=False,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def record_counts(self, stocktake_id: str, data: StocktakeCountsRequest) -> Stocktake:
        """Save physical counts and compute variances against snapshot book quantities."""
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
        book_by_ing = {
            str(entry["ingredient_id"]): Decimal(str(entry["book_quantity"]))
            for entry in session.snapshot_json
        }
        recorded: list[dict[str, object]] = []
        discrepancies = 0
        for line in data.counts:
            book_qty = book_by_ing.get(line.ingredient_id, Decimal("0"))
            variance = line.counted_quantity - book_qty
            if variance != Decimal("0"):
                discrepancies += 1
            recorded.append(
                {
                    "ingredient_id": line.ingredient_id,
                    "book_quantity": str(book_qty),
                    "counted_quantity": str(line.counted_quantity),
                    "manual_loss_quantity": str(line.manual_loss_quantity),
                    "variance": str(variance),
                }
            )
        session.counts_json = recorded
        session.discrepancy_count = discrepancies
        self.db.commit()
        self.db.refresh(session)
        return session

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
