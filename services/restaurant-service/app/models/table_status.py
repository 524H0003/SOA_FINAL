"""TableStatus definition."""

import enum


class TableStatus(enum.StrEnum):
    """Table status."""

    AVAILABLE = "available"
    OCCUPIED = "occupied"
    RESERVED = "reserved"
    MAINTENANCE = "maintenance"
