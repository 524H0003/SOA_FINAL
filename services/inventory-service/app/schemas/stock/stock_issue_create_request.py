"""StockIssueCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class StockIssueCreateRequest(BaseModel):
    """Request to create a new stock issue."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    reference_type: str = Field(..., examples=["order"])
    reference_id: str = Field(..., examples=["order-123"])
    quantity_issued: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["For order #123"])
