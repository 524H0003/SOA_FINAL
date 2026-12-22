"""ErrorDetail definition."""

from pydantic import BaseModel


class ErrorDetail(BaseModel):
    """Individual error detail."""

    code: str
    message: str
    field: str | None = None
