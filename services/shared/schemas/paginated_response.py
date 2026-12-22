"""Generic paginated response wrapper."""

from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """Standard paginated collection envelope."""

    items: list[T]
    total: int
    skip: int
    limit: int
