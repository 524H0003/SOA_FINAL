"""OrderQuoteRequest schema for POST /api/v1/orders/quote (UC-014)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderQuoteRequest(BaseModel):
    """Payload to lock a versioned checkout quote and reserve inventory/voucher holds."""

    order_id: str = Field(..., min_length=1, max_length=36)
    voucher_code: str | None = Field(default=None, min_length=1, max_length=64)

    model_config = ConfigDict(extra="forbid")
