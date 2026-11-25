"""Shared base schemas for all services."""

from datetime import datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict


class BaseResponseSchema(BaseModel):
    """Base response schema with common fields.

    All response models should inherit from this.
    """

    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BaseCreateSchema(BaseModel):
    """Base create schema.

    All create request models should inherit from this.
    """

    model_config = ConfigDict(from_attributes=True)


class BaseUpdateSchema(BaseModel):
    """Base update schema with optional fields.

    All update request models should inherit from this.
    """

    model_config = ConfigDict(from_attributes=True)


class PaginationParams(BaseModel):
    """Pagination parameters."""

    skip: int = 0
    limit: int = 100


T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """Paginated response wrapper."""

    items: list[T]
    total: int
    skip: int
    limit: int
