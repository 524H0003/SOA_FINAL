"""WarehouseType enum defining warehouse classification in the hierarchy."""

from enum import StrEnum


class WarehouseType(StrEnum):
    """Warehouse classification supporting MAIN (central) and KITCHEN (operational) types."""

    MAIN = "MAIN"
    KITCHEN = "KITCHEN"
