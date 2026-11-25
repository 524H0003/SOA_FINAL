"""BranchStatus definition."""

import enum


class BranchStatus(enum.StrEnum):
    """Branch service status."""

    OPEN = "open"
    CLOSED = "closed"
