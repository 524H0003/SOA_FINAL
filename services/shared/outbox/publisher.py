"""Publisher module."""

from abc import ABC, abstractmethod

from shared.events.envelope import EventEnvelope


class EventPublisher(ABC):
    """Abstract event publisher interface."""

    @abstractmethod
    def publish(self, event: EventEnvelope) -> None:
        """Publish an event to the message broker."""
        ...
