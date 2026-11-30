"""KitchenStation enum partitioning KDS orders by preparation station (UC-017)."""

from enum import StrEnum


class KitchenStation(StrEnum):
    """Kitchen display station routing categories."""

    HOT_POT = "HOT_POT"
    COLD_PREP = "COLD_PREP"
    BAR = "BAR"
