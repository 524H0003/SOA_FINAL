"""GatewayConfigResponse schema for GET/POST /api/v1/payments/gateways."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.payment_method import PaymentMethod


class GatewayConfigResponse(BaseModel):
    """Serialized payment gateway configuration."""

    id: str
    provider: str
    payment_method: PaymentMethod
    auth_scheme: str
    supported_currency: str
    webhook_secret_ref: str | None = None
    priority: int
    active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
