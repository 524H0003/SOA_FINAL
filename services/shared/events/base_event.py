"""BaseEvent definition."""

from pydantic import BaseModel


class BaseEvent(BaseModel):
    """Base class for all domain events."""

    pass
