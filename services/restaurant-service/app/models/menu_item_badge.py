"""MenuItemBadge enumeration for featured menu labels (UC-006, UC-008)."""

from __future__ import annotations

import enum


class MenuItemBadge(enum.StrEnum):
    """Featured dish badges displayed on the customer menu."""

    HOT = "HOT"
    NEW = "NEW"
    BEST_SELLER = "BEST_SELLER"
