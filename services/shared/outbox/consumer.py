"""Consumer module."""

from abc import ABC, abstractmethod

from shared.events.envelope import EventEnvelope
from sqlalchemy.orm import Session


class EventConsumer(ABC):
    """Abstract event consumer interface."""

    @abstractmethod
    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Handle an event within a database transaction."""
        ...
