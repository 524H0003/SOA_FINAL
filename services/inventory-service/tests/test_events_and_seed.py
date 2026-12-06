"""Integration tests for InventoryEventConsumer deduplication, outbox, and seed helper."""

from decimal import Decimal
from uuid import uuid4

import pytest
from shared.events.envelope import EventEnvelope
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer
from sqlalchemy.orm import Session

from app import helper
from app.consumers.inventory_event_consumer import InventoryEventConsumer
from app.models.event_outbox import EventOutbox
from app.models.hold_status import HoldStatus
from app.models.processed_event import ProcessedEvent
from app.models.stock import Stock
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_dish_item_input import HoldDishItemInput
from app.services.hold.hold_service import HoldService


@pytest.mark.integration
def test_event_consumer_handles_payment_and_cancel_events_idempotently(
    db_session: Session,
    seeded_inv: dict[str, str],
) -> None:
    """Verify PaymentReconciliationRequired, PaymentSucceeded, PaymentFailed, and dedup."""
    b1 = seeded_inv["branch_1_id"]
    hold_svc = HoldService(db_session)

    h1, _ = hold_svc.create_hold(
        HoldCreateRequest(
            branch_id=b1,
            order_id="ord-ev-1",
            items=[HoldDishItemInput(menu_item_id="dish-1", quantity=1)],
        )
    )
    h2, _ = hold_svc.create_hold(
        HoldCreateRequest(
            branch_id=b1,
            order_id="ord-ev-2",
            items=[HoldDishItemInput(menu_item_id="dish-1", quantity=2)],
        )
    )

    consumer = DeduplicatingConsumer(
        InventoryEventConsumer(),
        consumer_name="inventory-service",
        model=ProcessedEvent,
    )

    # Reconciling event protects h1
    ev_rec = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentReconciliationRequired",
        producer="payment-service",
        payload={"hold_id": h1.hold_id, "order_id": "ord-ev-1"},
    )
    assert consumer.process(ev_rec, db_session) is True
    db_session.commit()
    assert hold_svc.get_hold(h1.hold_id).status == HoldStatus.RECONCILING

    # PaymentSucceeded consumes h1 and emits StockConsumed outbox; replay deduplicated
    ev_ok = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentSucceeded",
        producer="payment-service",
        payload={"hold_id": h1.hold_id, "order_id": "ord-ev-1"},
    )
    assert consumer.process(ev_ok, db_session) is True
    db_session.commit()
    assert hold_svc.get_hold(h1.hold_id).status == HoldStatus.CONSUMED
    assert consumer.process(ev_ok, db_session) is False

    # OrderCancelled releases h2 by order_id and restores reserved_quantity
    ev_cancel = EventEnvelope(
        event_id=uuid4(),
        event_type="OrderCancelled",
        producer="order-service",
        payload={"order_id": "ord-ev-2"},
    )
    assert consumer.process(ev_cancel, db_session) is True
    db_session.commit()
    assert hold_svc.get_hold(h2.hold_id).status == HoldStatus.RELEASED

    # Unrelated event ignored cleanly
    ev_other = EventEnvelope(
        event_id=uuid4(),
        event_type="OrderReady",
        producer="order-service",
        payload={"order_id": "ord-ev-1"},
    )
    assert consumer.process(ev_other, db_session) is True
    db_session.commit()

    # Query KITCHEN warehouse stock where holds are created
    kitchen_wh = (
        db_session.query(Warehouse)
        .filter(
            Warehouse.branch_id == b1,
            Warehouse.warehouse_type == WarehouseType.KITCHEN,
            Warehouse.is_active.is_(True),
            Warehouse.is_deleted.is_(False),
        )
        .first()
    )
    assert kitchen_wh is not None
    beef_stock = (
        db_session.query(Stock)
        .filter(
            Stock.ingredient_id == seeded_inv["beef_id"],
            Stock.warehouse_id == kitchen_wh.id,
            Stock.is_deleted.is_(False),
        )
        .first()
    )
    assert beef_stock is not None
    # Only h1 (0.2kg) remains reserved pending end-of-day close; h2 (0.4kg) was released
    assert beef_stock.reserved_quantity == Decimal("0.2000")

    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"StockReserved", "StockConsumed", "StockHoldReleased"}.issubset(outbox_types)


@pytest.mark.integration
def test_helper_seed_demo_inventory_idempotent_and_cli(db_session: Session) -> None:
    """Verify app/helper.py seed_demo_inventory idempotency and CLI entry point."""
    assert helper.seed_demo_inventory(branch_id="demo-b1") is True
    assert helper.seed_demo_inventory(branch_id="demo-b1") is False

    helper.main(["--seed-demo", "--branch-id", "demo-b2"])
    branch_ids = {w.branch_id for w in db_session.query(Warehouse).all()}
    assert {"demo-b1", "demo-b2"}.issubset(branch_ids)

    with pytest.raises(SystemExit) as err:
        helper.main([])
    assert err.value.code == 2
