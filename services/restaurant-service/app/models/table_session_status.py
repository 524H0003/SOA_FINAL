"""TableSessionStatus enumeration."""

from __future__ import annotations

import enum


class TableSessionStatus(enum.StrEnum):
    """Lifecycle status of a dining table session."""

    OPEN = "OPEN"
    CLOSED = "CLOSED"
