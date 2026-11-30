"""QuoteStatus enum tracking versioned checkout quote lifecycle (UC-013..016)."""

from enum import StrEnum


class QuoteStatus(StrEnum):
    """Lifecycle states of a checkout quote snapshot."""

    DRAFT = "DRAFT"
    LOCKED = "LOCKED"
    INVALIDATED = "INVALIDATED"
    EXPIRED = "EXPIRED"
