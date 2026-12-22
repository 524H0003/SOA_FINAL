"""ReviewResponse schema for UC-041."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ReviewResponse(BaseModel):
    """Serialized customer review."""

    id: str
    branch_id: str
    table_number: str | None = None
    order_id: str | None = None
    customer_name: str | None = None
    customer_phone: str | None = None
    rating: int
    topic: str
    comment: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
