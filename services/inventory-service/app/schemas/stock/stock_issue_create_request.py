"""StockIssueCreateRequest schema for POST /api/v1/stock-issues (UC-022)."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StockIssueCreateRequest(BaseModel):
    """Payload to create an operational stock issue or kitchen order pick request."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    ingredient_id: str = Field(..., min_length=1, max_length=36)
    quantity_issued: Decimal = Field(..., gt=Decimal("0"))
    unit: str = Field(..., min_length=1, max_length=20)
    reference_type: str = Field(default="OPERATIONAL", min_length=1, max_length=50)
    reference_id: str = Field(..., min_length=1, max_length=36)
    notes: str | None = Field(default=None, max_length=1000)

    model_config = ConfigDict(extra="forbid")
