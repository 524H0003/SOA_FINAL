"""MenuItemState definition."""

import enum


class MenuItemState(enum.StrEnum):
    """Menu item state."""

    DRAFT = "draft"
    PUBLISHED = "published"
    UNAVAILABLE = "unavailable"
    ARCHIVED = "archived"
