"""QuoteStatus enum tracking versioned checkout quote lifecycle (UC-014..016)."""

from enum import StrEnum


class QuoteStatus(StrEnum):
    """Lifecycle states of a checkout quote snapshot."""

    ACTIVE = "ACTIVE"
    SUPERSEDED = "SUPERSEDED"
    LOCKED = "LOCKED"
    INVALIDATED = "INVALIDATED"
    EXPIRED = "EXPIRED"
