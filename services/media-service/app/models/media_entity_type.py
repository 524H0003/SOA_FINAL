"""Entity types that may own uploaded media objects."""

from enum import StrEnum


class MediaEntityType(StrEnum):
    """Supported media owner categories used in generated object keys."""

    RESTAURANTS = "restaurants"
    MENU_ITEMS = "menu-items"
