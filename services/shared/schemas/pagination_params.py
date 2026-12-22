"""Standard pagination query parameters."""

from pydantic import BaseModel, Field


class PaginationParams(BaseModel):
    """Pagination offset and page size parameters."""

    skip: int = Field(default=0, ge=0)
    limit: int = Field(default=100, ge=1, le=1000)
