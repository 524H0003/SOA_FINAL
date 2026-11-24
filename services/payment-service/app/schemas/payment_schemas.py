"""Pydantic schemas for Payment service."""

from typing import Optional
from decimal import Decimal
from pydantic import BaseModel, Field
from app.models.payment import PaymentStatus, PaymentMethod

class PaymentCreateRequest(BaseModel):
    """Request to create a new payment."""

    order_id: str = Field(..., example="order-123")
    amount: Decimal = Field(..., example=150000)
    method: PaymentMethod = Field(..., example=PaymentMethod.CARD)
    transaction_id: Optional[str] = Field(None, example="txn_abc123")

class PaymentResponse(BaseModel):
    """Payment response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    order_id: str = Field(..., example="order-123")
    amount: Decimal = Field(..., example=150000)
    status: PaymentStatus = Field(..., example=PaymentStatus.PENDING)
    method: PaymentMethod = Field(..., example=PaymentMethod.CARD)
    transaction_id: Optional[str] = Field(None, example="txn_abc123")
    paid_at: Optional[str] = Field(None, example="2024-01-15T10:30:00Z")

    class Config:
        from_attributes = True

class PaymentUpdateRequest(BaseModel):
    """Request to update payment status."""

    status: PaymentStatus = Field(..., example=PaymentStatus.COMPLETED)
    transaction_id: Optional[str] = Field(None, example="txn_abc123")
