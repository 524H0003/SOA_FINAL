"""OrderQuoteSnapshot DTO nested inside OrderSnapshot from Order Service."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrderQuoteSnapshot(BaseModel):
    """Minimal locked/active quote data including hold_references for UC-028."""

    id: str
    version: int
    total_amount: Decimal = Decimal("0.00")
    status: str = "ACTIVE"
    hold_references: dict[str, object] = Field(default_factory=dict)

    model_config = ConfigDict(extra="ignore")
