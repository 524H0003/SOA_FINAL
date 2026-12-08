"""Tracer for ingredient flow linked to an order."""

from sqlalchemy.orm import Session

from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.stock_issue import StockIssue
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.schemas.traceability.traceability_order_item_dict import (
    TraceabilityOrderItemDict,
)
from app.schemas.traceability.traceability_order_response_dict import (
    TraceabilityOrderResponseDict,
)
from app.services.traceability.traceability_lookup_helper import (
    TraceabilityLookupHelper,
)
from app.services.traceability.traceability_receipt_helper import (
    TraceabilityReceiptHelper,
)


class TraceabilityOrderTracer:
    """Build the traceability chain for a single order."""

    def __init__(self, db: Session) -> None:
        """Initialize the tracer with a database session."""
        self.db = db
        self.lookup_helper = TraceabilityLookupHelper(db)
        self.receipt_helper = TraceabilityReceiptHelper(db)

    def trace_by_order(self, order_id: str) -> TraceabilityOrderResponseDict:
        """Trace ingredient flow for a specific order.

        Returns chain: Order -> StockHold (HOLD_CONSUME ledger) /
        StockIssue -> Stock -> StockReceiptLine -> StockReceipt -> Supplier
        """
        holds = (
            self.db.query(StockHold)
            .filter(
                StockHold.reference_id == order_id,
                StockHold.reference_type == "ORDER",
                StockHold.is_deleted.is_(False),
            )
            .all()
        )

        issues = (
            self.db.query(StockIssue)
            .filter(
                StockIssue.reference_id == order_id,
                StockIssue.reference_type == "ORDER",
                StockIssue.is_deleted.is_(False),
            )
            .all()
        )

        trace_chain: list[TraceabilityOrderItemDict] = []

        for hold in holds:
            stock = self.db.query(Stock).filter(Stock.id == hold.stock_id).first()
            if not stock:
                continue

            ledger_entries = (
                self.db.query(StockLedger)
                .filter(
                    StockLedger.reference_type == "STOCK_HOLD",
                    StockLedger.reference_id == hold.hold_group_id,
                    StockLedger.change_type == StockLedgerType.HOLD_CONSUME,
                    StockLedger.is_deleted.is_(False),
                )
                .all()
            )

            if not ledger_entries and hold.status == HoldStatus.CONSUMED:
                receipt_trace = self.receipt_helper.trace_receipt_chain(
                    stock.ingredient_id, stock.warehouse_id
                )
                trace_chain.append(
                    {
                        "entity_type": "STOCK_HOLD",
                        "entity_id": hold.id,
                        "order_id": order_id,
                        "trace_type": "HOLD_CONSUME",
                        "ingredient_id": stock.ingredient_id,
                        "ingredient_name": self.lookup_helper.get_ingredient_name(
                            stock.ingredient_id
                        ),
                        "warehouse_id": stock.warehouse_id,
                        "warehouse_name": self.lookup_helper.get_warehouse_name(stock.warehouse_id),
                        "quantity": float(-hold.quantity),
                        "ledger_id": hold.hold_group_id,
                        "ledger_created_at": (
                            hold.consumed_at.isoformat() if hold.consumed_at else None
                        ),
                        "receipt_chain": receipt_trace,
                    }
                )
                continue

            for ledger in ledger_entries:
                receipt_trace = self.receipt_helper.trace_receipt_chain(
                    stock.ingredient_id, stock.warehouse_id
                )
                trace_chain.append(
                    {
                        "entity_type": "STOCK_HOLD",
                        "entity_id": hold.id,
                        "order_id": order_id,
                        "trace_type": "HOLD_CONSUME",
                        "ingredient_id": stock.ingredient_id,
                        "ingredient_name": self.lookup_helper.get_ingredient_name(
                            stock.ingredient_id
                        ),
                        "warehouse_id": stock.warehouse_id,
                        "warehouse_name": self.lookup_helper.get_warehouse_name(stock.warehouse_id),
                        "quantity": float(ledger.quantity_change),
                        "ledger_id": ledger.id,
                        "ledger_created_at": ledger.created_at.isoformat()
                        if ledger.created_at
                        else None,
                        "receipt_chain": receipt_trace,
                    }
                )

        for issue in issues:
            stock = (
                self.db.query(Stock)
                .filter(
                    Stock.warehouse_id == issue.warehouse_id,
                    Stock.ingredient_id == issue.ingredient_id,
                    Stock.is_deleted.is_(False),
                )
                .first()
            )
            if not stock:
                continue

            ledger_entries = (
                self.db.query(StockLedger)
                .filter(
                    StockLedger.reference_type == "STOCK_ISSUE",
                    StockLedger.reference_id == issue.id,
                    StockLedger.change_type == StockLedgerType.ISSUE,
                    StockLedger.is_deleted.is_(False),
                )
                .all()
            )

            for ledger in ledger_entries:
                receipt_trace = self.receipt_helper.trace_receipt_chain(
                    stock.ingredient_id, stock.warehouse_id
                )
                trace_chain.append(
                    {
                        "entity_type": "STOCK_ISSUE",
                        "entity_id": issue.id,
                        "order_id": order_id,
                        "trace_type": "STOCK_ISSUE",
                        "ingredient_id": stock.ingredient_id,
                        "ingredient_name": self.lookup_helper.get_ingredient_name(
                            stock.ingredient_id
                        ),
                        "warehouse_id": stock.warehouse_id,
                        "warehouse_name": self.lookup_helper.get_warehouse_name(stock.warehouse_id),
                        "quantity": float(ledger.quantity_change),
                        "ledger_id": ledger.id,
                        "ledger_created_at": ledger.created_at.isoformat()
                        if ledger.created_at
                        else None,
                        "receipt_chain": receipt_trace,
                    }
                )

        return {
            "order_id": order_id,
            "trace_chain": trace_chain,
        }
