"""StockIssueStatus enum for UC-023 two-step issue/pick confirmation."""

from enum import StrEnum


class StockIssueStatus(StrEnum):
    """Lifecycle states of a stock issue or kitchen pick document."""

    DRAFT = "DRAFT"
    CONFIRMED = "CONFIRMED"
