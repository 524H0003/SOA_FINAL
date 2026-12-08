"""Integration tests for BR-011 dual-branch OrderEventConsumer and CLI seed helper."""

from decimal import Decimal
from uuid import uuid4

import pytest
from shared.events.envelope import EventEnvelope
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer
from sqlalchemy.orm import Session

from app import helper
from app.consumers.order_event_consumer import OrderEventConsumer
from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.order_status import OrderStatus
from app.models.processed_event import ProcessedEvent


@pytest.mark.integration
def test_br011_dual_branch_confirmation_and_deduplication(db_session: Session) -> None:
    """Order becomes CONFIRMED only after BOTH PaymentSucceeded AND StockConsumed arrive."""
    order1 = Order(
        branch_id="b1",
        session_id="s1",
        status=OrderStatus.PAYMENT_PENDING,
        total_amount=Decimal("100000.00"),
        is_deleted=False,
    )
    order2 = Order(
        branch_id="b1",
        session_id="s1",
        status=OrderStatus.PAYMENT_PENDING,
        total_amount=Decimal("50000.00"),
        is_deleted=False,
    )
    db_session.add_all([order1, order2])
    db_session.commit()

    consumer = DeduplicatingConsumer(
        OrderEventConsumer(),
        consumer_name="order-service",
        model=ProcessedEvent,
    )

    # First branch ONLY (PaymentSucceeded) -> stays PAYMENT_PENDING
    ev_pay = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentSucceeded",
        producer="payment-service",
        payload={"order_id": order1.id},
    )
    assert consumer.process(ev_pay, db_session) is True
    db_session.commit()
    order1_mid = db_session.query(Order).filter(Order.id == order1.id).one()
    assert order1_mid.payment_succeeded is True
    assert order1_mid.stock_consumed is False
    assert order1_mid.status == OrderStatus.PAYMENT_PENDING

    # Replay same PaymentSucceeded -> deduplicated False
    assert consumer.process(ev_pay, db_session) is False

    # Second branch (StockConsumed) -> transitions to CONFIRMED and emits OrderConfirmed
    ev_stock = EventEnvelope(
        event_id=uuid4(),
        event_type="StockConsumed",
        producer="inventory-service",
        payload={"order_id": order1.id},
    )
    assert consumer.process(ev_stock, db_session) is True
    db_session.commit()
    order1_final = db_session.query(Order).filter(Order.id == order1.id).one()
    assert order1_final.status == OrderStatus.CONFIRMED

    # PaymentFailed cancels order2 and emits OrderCancelled
    ev_fail = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentFailed",
        producer="payment-service",
        payload={"order_id": order2.id},
    )
    assert consumer.process(ev_fail, db_session) is True
    db_session.commit()
    order2_final = db_session.query(Order).filter(Order.id == order2.id).one()
    assert order2_final.status == OrderStatus.CANCELLED

    # Unrelated event ignored cleanly
    ev_other = EventEnvelope(
        event_id=uuid4(),
        event_type="StockReconciled",
        producer="inventory-service",
        payload={"order_id": order1.id},
    )
    assert consumer.process(ev_other, db_session) is True
    db_session.commit()

    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"OrderConfirmed", "OrderCancelled"}.issubset(outbox_types)


@pytest.mark.integration
def test_helper_seed_demo_order_idempotent_and_cli(db_session: Session) -> None:
    """Verify app/helper.py seed_demo_order idempotency and CLI entry point."""
    assert helper.seed_demo_order(branch_id="demo-b1") is True
    assert helper.seed_demo_order(branch_id="demo-b1") is False

    helper.main(["--seed-demo", "--branch-id", "demo-b2"])
    branches = {o.branch_id for o in db_session.query(Order).all()}
    assert {"demo-b1", "demo-b2"}.issubset(branches)

    with pytest.raises(SystemExit) as err:
        helper.main([])
    assert err.value.code == 2
