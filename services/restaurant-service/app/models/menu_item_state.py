"""MenuItemState enumeration matching menu-item-state.puml."""

from __future__ import annotations

import enum


class MenuItemState(enum.StrEnum):
    """Menu item lifecycle states."""

    DRAFT = "DRAFT"
    AVAILABLE = "AVAILABLE"
    UNAVAILABLE = "UNAVAILABLE"
    ARCHIVED = "ARCHIVED"
