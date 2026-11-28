"""KitchenStation enumeration for KDS station routing (UC-009, UC-018)."""

from __future__ import annotations

import enum


class KitchenStation(enum.StrEnum):
    """Kitchen preparation stations."""

    HOT_POT = "HOT_POT"
    COLD_PREP = "COLD_PREP"
    BAR = "BAR"
