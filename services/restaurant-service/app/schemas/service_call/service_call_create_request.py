"""ServiceCallCreateRequest schema for POST /api/v1/service-calls (UC-044)."""

from pydantic import BaseModel, ConfigDict, Field


class ServiceCallCreateRequest(BaseModel):
    """Customer QR table assistance call payload."""

    qr_token: str = Field(..., min_length=1, max_length=255)
    request_type: str = Field(..., min_length=1, max_length=100)

    model_config = ConfigDict(extra="forbid")
