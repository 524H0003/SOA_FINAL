"""ErrorResponse definition."""

from pydantic import BaseModel, ConfigDict


class ErrorResponse(BaseModel):
    """Standard error response."""

    detail: str

    model_config = ConfigDict(from_attributes=True)
