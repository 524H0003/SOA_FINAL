"""TableStatus enumeration matching UC-010/UC-011/UC-012."""

from __future__ import annotations

import enum


class TableStatus(enum.StrEnum):
    """Operational state of a dining table."""

    AVAILABLE = "AVAILABLE"
    OCCUPIED = "OCCUPIED"
    RESERVED = "RESERVED"
    OUT_OF_SERVICE = "OUT_OF_SERVICE"
