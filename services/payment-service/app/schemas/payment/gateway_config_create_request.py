"""GatewayConfigCreateRequest schema for PaymentGatewayConfig setup."""

from pydantic import BaseModel, Field

from app.models.payment_method import PaymentMethod


class GatewayConfigCreateRequest(BaseModel):
    """Payload to register an active payment gateway configuration."""

    provider: str = Field(..., min_length=2, max_length=50)
    payment_method: PaymentMethod
    auth_scheme: str = Field(default="APIKEY", max_length=20)
    supported_currency: str = Field(default="VND", min_length=3, max_length=3)
    webhook_secret_ref: str | None = Field(default="SEPAY_WEBHOOK_API_KEY", max_length=255)
    priority: int = Field(default=10, ge=1)
    active: bool = True
