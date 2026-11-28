"""ShelfLifeLabelStatus enum for UC-039 label and disposal approval lifecycle."""

from enum import StrEnum


class ShelfLifeLabelStatus(StrEnum):
    """Lifecycle states of a printed thermal shelf-life label."""

    ACTIVE = "ACTIVE"
    PENDING_DISPOSAL = "PENDING_DISPOSAL"
    DISPOSED = "DISPOSED"
    VOIDED = "VOIDED"
