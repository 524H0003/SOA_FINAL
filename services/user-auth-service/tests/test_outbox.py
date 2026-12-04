"""Integration tests verifying service-owned EventOutbox and ProcessedEvent tables."""

from uuid import uuid4

import pytest
from app.models.event_outbox import EventOutbox
from app.models.processed_event import ProcessedEvent
from sqlalchemy.orm import Session

from shared.events.envelope import EventEnvelope
from shared.outbox.consumer import EventConsumer
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer
from shared.outbox.outbox_publisher import OutboxPublisher

pytestmark = pytest.mark.integration


class NoopConsumer(EventConsumer):
    """Minimal consumer counting unique processed events."""

    def __init__(self) -> None:
        """Initialize processed counter."""
        self.count = 0

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Increment counter on first delivery."""
        self.count += 1


def test_service_owned_outbox_and_dedup_tables(db_session: Session) -> None:
    """Verify EventOutbox and ProcessedEvent tables exist on user-auth Base.metadata."""
    publisher = OutboxPublisher(db_session, model=EventOutbox)
    agg_id = uuid4()
    staged = publisher.add_event(
        event_type="UserRoleUpdated",
        aggregate_type="User",
        aggregate_id=agg_id,
        payload={"user_id": str(agg_id), "role_name": "MANAGER"},
        producer="user-auth-service",
    )
    db_session.commit()

    rows = db_session.query(EventOutbox).filter(EventOutbox.aggregate_id == str(agg_id)).all()
    assert len(rows) == 1
    assert rows[0].event_id == staged.event_id

    envelope = EventEnvelope(
        event_type="UserRoleUpdated",
        producer="user-auth-service",
        payload={"user_id": str(agg_id)},
    )
    consumer = NoopConsumer()
    dedup = DeduplicatingConsumer(consumer, consumer_name="user-auth-test", model=ProcessedEvent)
    assert dedup.process(envelope, db_session) is True
    db_session.commit()
    assert dedup.process(envelope, db_session) is False
    assert consumer.count == 1
