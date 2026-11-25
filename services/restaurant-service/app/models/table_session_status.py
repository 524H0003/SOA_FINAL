"""TableSessionStatus definition."""

import enum


class TableSessionStatus(enum.StrEnum):
    """Table session status."""

    OPEN = "open"
    CLOSED = "closed"
