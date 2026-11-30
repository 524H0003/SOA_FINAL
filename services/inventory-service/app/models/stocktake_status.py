"""StocktakeStatus enum for UC-023 stocktake and end-of-day closing."""

from enum import StrEnum


class StocktakeStatus(StrEnum):
    """Lifecycle states of a warehouse stocktake session."""

    OPEN = "OPEN"
    CLOSED = "CLOSED"
