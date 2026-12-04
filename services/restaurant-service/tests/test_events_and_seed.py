"""Integration tests for RestaurantEventConsumer, EventOutbox, and CLI seed helper."""

from uuid import uuid4

import pytest
from app import helper
from app.consumers.restaurant_event_consumer import RestaurantEventConsumer
from app.models.event_outbox import EventOutbox
from app.models.processed_event import ProcessedEvent
from app.models.restaurant import Restaurant
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest
from app.services.table_session.table_session_service import TableSessionService
from sqlalchemy.orm import Session

from shared.events.envelope import EventEnvelope
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer


@pytest.mark.integration
def test_event_consumer_increments_round_count_idempotently(
    db_session: Session,
    seeded_env: dict[str, str],
) -> None:
    """OrderQuoteLocked increments TableSession.round_count once and deduplicates replay."""
    svc = TableSessionService(db_session)
    table_session, _ = svc.open_session(
        TableSessionOpenRequest(
            table_id=seeded_env["table_1_id"],
            branch_id=seeded_env["branch_1_id"],
        ),
        opened_by="waiter-b1",
    )
    assert table_session.round_count == 0

    consumer = DeduplicatingConsumer(
        RestaurantEventConsumer(),
        consumer_name="restaurant-service",
        model=ProcessedEvent,
    )
    quote_event = EventEnvelope(
        event_id=uuid4(),
        event_type="OrderQuoteLocked",
        producer="order-service",
        payload={"session_id": table_session.id, "order_id": "ord-1"},
    )
    assert consumer.process(quote_event, db_session) is True
    db_session.commit()
    db_session.refresh(table_session)
    assert table_session.round_count == 1

    # Replay same event_id -> deduplicated
    assert consumer.process(quote_event, db_session) is False
    db_session.refresh(table_session)
    assert table_session.round_count == 1

    # Unrelated event type & invalid session_id payload are safely ignored
    other_event = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentSucceeded",
        producer="payment-service",
        payload={"session_id": table_session.id},
    )
    bad_payload_event = EventEnvelope(
        event_id=uuid4(),
        event_type="OrderQuoteLocked",
        producer="order-service",
        payload={"session_id": ""},
    )
    assert consumer.process(other_event, db_session) is True
    assert consumer.process(bad_payload_event, db_session) is True
    db_session.commit()
    db_session.refresh(table_session)
    assert table_session.round_count == 1


@pytest.mark.integration
def test_event_outbox_persists_records(db_session: Session) -> None:
    """Verify EventOutbox model persists cleanly with default unpublished state."""
    record = EventOutbox(
        aggregate_type="MenuItem",
        aggregate_id="item-1",
        event_type="MenuItemUpdated",
        producer="restaurant-service",
        payload={"item_id": "item-1", "version": 2},
    )
    db_session.add(record)
    db_session.commit()
    db_session.refresh(record)
    assert record.id is not None
    assert record.published_at is None
    assert record.retry_count == 0
    assert record.version == 1


@pytest.mark.integration
def test_helper_seed_demo_and_cli_entry_points(db_session: Session) -> None:
    """Verify app/helper.py create_restaurant, idempotent seed_demo_restaurant, and CLI."""
    assert helper.seed_demo_restaurant() is True
    assert helper.seed_demo_restaurant() is False

    created = helper.create_restaurant(name="Helper Hotpot", description="Direct helper")
    assert created.name == "Helper Hotpot"

    helper.main(["--seed-demo"])
    helper.main(["--name", "CLI Hotpot", "--description", "Created via CLI"])

    names = [r.name for r in db_session.query(Restaurant).all()]
    assert "Haidilao Demo Hotpot" in names
    assert "Helper Hotpot" in names
    assert "CLI Hotpot" in names

    with pytest.raises(SystemExit) as exit_err:
        helper.main([])
    assert exit_err.value.code == 2
