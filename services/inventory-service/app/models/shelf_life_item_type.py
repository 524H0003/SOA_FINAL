"""ShelfLifeItemType enum distinguishing opened raw stock vs prep batches (UC-038)."""

from enum import StrEnum


class ShelfLifeItemType(StrEnum):
    """Type of thermal Date label tracked under UC-038."""

    RAW_OPENED = "RAW_OPENED"
    PREP_BATCH = "PREP_BATCH"
