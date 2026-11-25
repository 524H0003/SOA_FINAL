"""OrderResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrderResponse(BaseModel):
    """Order response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    user_id: str = Field(..., examples=["user-123"])
    restaurant_id: str = Field(..., examples=["restaurant-456"])
    status: str = Field(..., examples=["pending"])
    total_amount: Decimal = Field(..., examples=[150000])
    delivery_address: str | None = Field(None, examples=["123 Main Street"])
    notes: str | None = Field(None, examples=["No onions please"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
