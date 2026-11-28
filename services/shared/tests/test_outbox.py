"""Unit tests for portable SQLite/PostgreSQL outbox, deduplication, and relay."""

from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from shared.events.envelope import EventEnvelope
from shared.outbox.consumer import EventConsumer
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer
from shared.outbox.event_outbox import EventOutbox
from shared.outbox.models import SharedBase
from shared.outbox.outbox_publisher import OutboxPublisher
from shared.outbox.outbox_relay import OutboxRelay
from shared.outbox.publisher import EventPublisher

pytestmark = pytest.mark.unit


class RecordingConsumer(EventConsumer):
    """Test consumer recording handled event IDs."""

    def __init__(self) -> None:
        """Initialize handled event tracker."""
        self.handled: list[str] = []

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Record the event_id."""
        self.handled.append(str(event.event_id))


class StubPublisher(EventPublisher):
    """Test publisher that can either succeed or fail on demand."""

    def __init__(self, *, should_fail: bool = False) -> None:
        """Configure stub failure mode."""
        self.should_fail = should_fail
        self.published: list[EventEnvelope] = []

    def publish(self, event: EventEnvelope) -> None:
        """Publish or raise RuntimeError."""
        if self.should_fail:
            raise RuntimeError("broker down")
        self.published.append(event)


def test_outbox_publisher_relay_and_deduplication_on_sqlite() -> None:
    """Verify portable JSON outbox, retry tracking, and single-PK dedup on SQLite."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SharedBase.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine)

    with session_factory() as db:
        outbox = OutboxPublisher(db)
        staged = outbox.add_event(
            event_type="OrderConfirmed",
            aggregate_type="Order",
            aggregate_id=uuid4(),
            payload={"order_id": "ord-1"},
            producer="order-service",
            correlation_id=uuid4(),
            version=2,
        )
        db.commit()
        assert staged.version == 2

        failing_relay = OutboxRelay(StubPublisher(should_fail=True), max_retries=3)
        pub_count, fail_count = failing_relay.relay_pending(db)
        assert (pub_count, fail_count) == (0, 1)

        ok_publisher = StubPublisher(should_fail=False)
        ok_relay = OutboxRelay(ok_publisher, max_retries=3)
        pub_count, fail_count = ok_relay.relay_pending(db)
        assert (pub_count, fail_count) == (1, 0)
        assert len(ok_publisher.published) == 1
        assert db.query(EventOutbox).filter(EventOutbox.published_at.is_not(None)).count() == 1

        envelope = ok_publisher.published[0]
        inner = RecordingConsumer()
        dedup = DeduplicatingConsumer(inner, consumer_name="inventory-service")
        assert dedup.process(envelope, db) is True
        db.commit()
        assert dedup.process(envelope, db) is False
        assert inner.handled == [str(envelope.event_id)]

    engine.dispose()
