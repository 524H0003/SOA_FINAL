"""ErrorResponse definition."""

from uuid import UUID

from pydantic import BaseModel, Field

from shared.middleware.error_detail import ErrorDetail


class ErrorResponse(BaseModel):
    """Standardized error response envelope."""

    error: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)
    request_id: UUID | None = None
