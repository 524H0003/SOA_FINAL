"""OrderPriority enum for kitchen preparation prioritization."""

from enum import StrEnum


class OrderPriority(StrEnum):
    """Priority tier of a dining order on KDS."""

    NORMAL = "NORMAL"
    HIGH = "HIGH"
    RUSH = "RUSH"
