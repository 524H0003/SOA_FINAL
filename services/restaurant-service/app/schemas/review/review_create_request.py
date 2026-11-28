"""ReviewCreateRequest schema for POST /api/v1/reviews (UC-042)."""

from pydantic import BaseModel, ConfigDict, Field


class ReviewCreateRequest(BaseModel):
    """Customer dining feedback payload validated against UC-042 constraints."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    table_number: str | None = Field(default=None, max_length=20)
    order_id: str | None = Field(default=None, max_length=36)
    rating: int = Field(..., ge=1, le=5)
    topic: str = Field(..., min_length=1, max_length=50)
    comment: str | None = Field(default=None, max_length=2000)

    model_config = ConfigDict(extra="forbid")
