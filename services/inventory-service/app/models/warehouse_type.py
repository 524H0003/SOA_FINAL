"""WarehouseType enum defining warehouse classification in the hierarchy."""

from enum import StrEnum


class WarehouseType(StrEnum):
    """Warehouse classification supporting MAIN (main stock) and ZONE (Kitchen/Bar) types."""

    MAIN = "MAIN"
    ZONE = "ZONE"
