"""Pydantic schemas for Restaurant & Menu service."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.branch import BranchStatus
from app.models.menu_item import MenuItemState
from app.models.table import TableSessionStatus, TableStatus


# Restaurant schemas
class RestaurantCreateRequest(BaseModel):
    """Request to create a new restaurant."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Gourmet Restaurant"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})


class RestaurantUpdateRequest(BaseModel):
    """Request to update a restaurant."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Gourmet Restaurant"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})


class RestaurantResponse(BaseModel):
    """Restaurant response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    name: str = Field(..., json_schema_extra={"example": "Gourmet Restaurant"})
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Branch schemas
class BranchCreateRequest(BaseModel):
    """Request to create a new branch."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Branch 1"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )


class BranchUpdateRequest(BaseModel):
    """Request to update a branch."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Branch 1"}
    )
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    status: BranchStatus | None = Field(None, json_schema_extra={"example": BranchStatus.OPEN})


class BranchResponse(BaseModel):
    """Branch response schema."""

    id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    name: str = Field(..., json_schema_extra={"example": "Branch 1"})
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    status: BranchStatus = Field(..., json_schema_extra={"example": BranchStatus.OPEN})
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Category schemas
class CategoryCreateRequest(BaseModel):
    """Request to create a new category."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Appetizers"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )


class CategoryUpdateRequest(BaseModel):
    """Request to update a category."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Appetizers"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )


class CategoryResponse(BaseModel):
    """Category response schema."""

    id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    name: str = Field(..., json_schema_extra={"example": "Appetizers"})
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Menu Item schemas
class MenuItemCreateRequest(BaseModel):
    """Request to create a new menu item."""

    name: str = Field(
        ..., min_length=1, max_length=100, json_schema_extra={"example": "Pho Bo"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal = Field(..., json_schema_extra={"example": 85000})
    cost_price: Decimal = Field(..., json_schema_extra={"example": 45000})
    category_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int = Field(15, json_schema_extra={"example": 20})


class MenuItemUpdateRequest(BaseModel):
    """Request to update a menu item."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Pho Bo"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal | None = Field(None, json_schema_extra={"example": 85000})
    cost_price: Decimal | None = Field(None, json_schema_extra={"example": 45000})
    category_id: str | None = Field(
        None, json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int | None = Field(None, json_schema_extra={"example": 20})
    state: MenuItemState | None = Field(
        None, json_schema_extra={"example": MenuItemState.PUBLISHED}
    )


class MenuItemResponse(BaseModel):
    """Menu item response schema."""

    id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    name: str = Field(..., json_schema_extra={"example": "Pho Bo"})
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal = Field(..., json_schema_extra={"example": 85000})
    cost_price: Decimal = Field(..., json_schema_extra={"example": 45000})
    category_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int = Field(..., json_schema_extra={"example": 20})
    state: MenuItemState = Field(
        ..., json_schema_extra={"example": MenuItemState.PUBLISHED}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Table schemas
class TableCreateRequest(BaseModel):
    """Request to create a new table."""

    number: str = Field(
        ..., min_length=1, max_length=20, json_schema_extra={"example": "T01"}
    )
    capacity: int = Field(4, ge=1, json_schema_extra={"example": 4})
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )


class TableUpdateRequest(BaseModel):
    """Request to update a table."""

    number: str | None = Field(
        None, min_length=1, max_length=20, json_schema_extra={"example": "T01"}
    )
    capacity: int | None = Field(None, ge=1, json_schema_extra={"example": 4})
    status: TableStatus | None = Field(
        None, json_schema_extra={"example": TableStatus.AVAILABLE}
    )


class TableResponse(BaseModel):
    """Table response schema."""

    id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    number: str = Field(..., json_schema_extra={"example": "T01"})
    capacity: int = Field(..., json_schema_extra={"example": 4})
    status: TableStatus = Field(
        ..., json_schema_extra={"example": TableStatus.AVAILABLE}
    )
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Table Session schemas
class TableSessionOpenRequest(BaseModel):
    """Request to open a table session."""

    table_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    opened_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )


class TableSessionCloseRequest(BaseModel):
    """Request to close a table session."""

    closed_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )


class TableSessionResponse(BaseModel):
    """Table session response schema."""

    id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    table_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    opened_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    status: TableSessionStatus = Field(
        ..., json_schema_extra={"example": TableSessionStatus.OPEN}
    )
    opened_at: datetime
    closed_at: datetime | None = None
    closed_by: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
