"""Pydantic schemas for Inventory service."""

from typing import Optional
from decimal import Decimal
from pydantic import BaseModel, Field

class InventoryCreateRequest(BaseModel):
    """Request to create a new inventory record."""

    ingredient_id: str = Field(..., example="ingredient-123")
    quantity: Decimal = Field(..., example=100)
    unit: str = Field("kg", example="kg")
    min_threshold: Decimal = Field(10, example=10)
    max_threshold: Decimal = Field(1000, example=1000)

class InventoryResponse(BaseModel):
    """Inventory response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    ingredient_id: str = Field(..., example="ingredient-123")
    quantity: Decimal = Field(..., example=100)
    unit: str = Field(..., example="kg")
    min_threshold: Decimal = Field(..., example=10)
    max_threshold: Decimal = Field(..., example=1000)

    class Config:
        from_attributes = True

class IngredientCreateRequest(BaseModel):
    """Request to create a new ingredient."""

    name: str = Field(..., min_length=1, max_length=100, example="Tomato")
    description: Optional[str] = Field(None, example="Fresh red tomatoes")
    unit: str = Field("kg", example="kg")
    cost_per_unit: Decimal = Field(..., example=25000)
    supplier_id: Optional[str] = Field(None, example="supplier-456")

class IngredientResponse(BaseModel):
    """Ingredient response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    name: str = Field(..., example="Tomato")
    description: Optional[str] = Field(None, example="Fresh red tomatoes")
    unit: str = Field(..., example="kg")
    cost_per_unit: Decimal = Field(..., example=25000)
    supplier_id: Optional[str] = Field(None, example="supplier-456")

    class Config:
        from_attributes = True
