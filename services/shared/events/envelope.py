"""Event envelope and base event types for choreography."""

from datetime import UTC, datetime
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class EventEnvelope(BaseModel):
    """Standard event envelope for all service events."""

    event_id: UUID = Field(default_factory=uuid4)
    event_type: str
    version: int = 1
    timestamp: datetime = Field(default_factory=lambda: datetime.now(UTC))
    correlation_id: UUID | None = None
    causation_id: UUID | None = None
    producer: str
    payload: dict[str, object]


class BaseEvent(BaseModel):
    """Base class for all domain events."""

    pass
