"""ErrorBody definition matching the standardized nested error envelope."""

from pydantic import BaseModel, Field


class ErrorBody(BaseModel):
    """Structured error object embedded under the top-level 'error' key."""

    code: str
    message: str
    request_id: str | None = None
    details: dict[str, object] = Field(default_factory=dict)
