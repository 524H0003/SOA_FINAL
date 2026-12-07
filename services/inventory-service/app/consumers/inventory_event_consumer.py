"""Idempotent event consumer for payment.events and order.events (UC-027)."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.events.envelope import EventEnvelope
from shared.metrics.context import get_metrics_bundle
from shared.outbox.consumer import EventConsumer
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.warehouse import Warehouse


class InventoryEventConsumer(EventConsumer):
    """React idempotently to PaymentSucceeded, PaymentFailed, OrderCancelled, and Reconciling."""

    @staticmethod
    def _find_holds(event: EventEnvelope, session: Session) -> list[StockHold]:
        """Locate active non-deleted hold rows by hold_id (hold_group_id) or order_id."""
        hold_id = event.payload.get("hold_id")
        order_id = event.payload.get("order_id")
        query = session.query(StockHold).filter(StockHold.is_deleted.is_(False))
        if isinstance(hold_id, str) and hold_id:
            return query.filter(
                (StockHold.hold_group_id == hold_id) | (StockHold.id == hold_id)
            ).all()
        if isinstance(order_id, str) and order_id:
            return query.filter(StockHold.reference_id == order_id).all()
        return []

    def _handle_payment_succeeded(
        self,
        holds: list[StockHold],
        event: EventEnvelope,
        session: Session,
    ) -> None:
        """Transition reserved/pending/reconciling holds to CONSUMED and emit StockConsumed."""
        now = datetime.now(UTC)
        consumable = {
            HoldStatus.RESERVED,
            HoldStatus.PAYMENT_PENDING,
            HoldStatus.RECONCILING,
        }
        updated_groups: set[str] = set()
        group_branch: dict[str, str] = {}
        for hold in holds:
            if hold.status in consumable:
                hold.status = HoldStatus.CONSUMED
                hold.consumed_at = now
                updated_groups.add(hold.hold_group_id)
                if hold.hold_group_id not in group_branch:
                    warehouse = session.get(Warehouse, hold.warehouse_id)
                    if warehouse is not None:
                        group_branch[hold.hold_group_id] = warehouse.branch_id
        metrics = get_metrics_bundle()
        for group_id in updated_groups:
            session.add(
                EventOutbox(
                    aggregate_type="StockHold",
                    aggregate_id=group_id,
                    event_type="StockConsumed",
                    producer="inventory-service",
                    payload={
                        "hold_id": group_id,
                        "order_id": str(event.payload.get("order_id", "")),
                    },
                )
            )
            if metrics is not None and group_id in group_branch:
                metrics.record_stock_consumed(group_branch[group_id])

    def _handle_release(
        self,
        holds: list[StockHold],
        event: EventEnvelope,
        session: Session,
    ) -> None:
        """Release unconsumed holds and restore available stock without modifying physical qty."""
        now = datetime.now(UTC)
        releasable = {
            HoldStatus.RESERVED,
            HoldStatus.PAYMENT_PENDING,
            HoldStatus.RECONCILING,
        }
        released_groups: set[str] = set()
        for hold in holds:
            if hold.status not in releasable:
                continue
            stock = session.query(Stock).filter(Stock.id == hold.stock_id).first()
            if stock is not None:
                stock.reserved_quantity = max(Decimal("0"), stock.reserved_quantity - hold.quantity)
            hold.status = HoldStatus.RELEASED
            hold.released_at = now
            released_groups.add(hold.hold_group_id)
        for group_id in released_groups:
            session.add(
                EventOutbox(
                    aggregate_type="StockHold",
                    aggregate_id=group_id,
                    event_type="StockHoldReleased",
                    producer="inventory-service",
                    payload={
                        "hold_id": group_id,
                        "order_id": str(event.payload.get("order_id", "")),
                    },
                )
            )

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Process PaymentSucceeded, PaymentFailed, OrderCancelled, PaymentReconciliation."""
        if event.event_type not in {
            "PaymentSucceeded",
            "PaymentFailed",
            "OrderCancelled",
            "PaymentReconciliationRequired",
        }:
            return
        holds = self._find_holds(event, session)
        if not holds:
            return
        if event.event_type == "PaymentSucceeded":
            self._handle_payment_succeeded(holds, event, session)
        elif event.event_type in {"PaymentFailed", "OrderCancelled"}:
            self._handle_release(holds, event, session)
        elif event.event_type == "PaymentReconciliationRequired":
            for hold in holds:
                if hold.status in {HoldStatus.RESERVED, HoldStatus.PAYMENT_PENDING}:
                    hold.status = HoldStatus.RECONCILING
