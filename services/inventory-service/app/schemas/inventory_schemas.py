"""Pydantic schemas for Inventory service."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class InventoryCreateRequest(BaseModel):
    """Request to create a new inventory record."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field("kg", examples=["kg"])
    min_threshold: Decimal = Field(Decimal("10"), examples=[Decimal("10")])
    max_threshold: Decimal = Field(Decimal("1000"), examples=[Decimal("1000")])


class InventoryUpdateRequest(BaseModel):
    """Request to update an inventory record."""

    quantity: Decimal | None = Field(None, examples=[Decimal("100")])
    unit: str | None = Field(None, examples=["kg"])
    min_threshold: Decimal | None = Field(None, examples=[Decimal("10")])
    max_threshold: Decimal | None = Field(None, examples=[Decimal("1000")])


class InventoryResponse(BaseModel):
    """Inventory response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity: Decimal = Field(..., examples=[Decimal("100")])
    reserved_quantity: Decimal = Field(..., examples=[Decimal("0")])
    unit: str = Field(..., examples=["kg"])
    min_threshold: Decimal = Field(..., examples=[Decimal("10")])
    max_threshold: Decimal = Field(..., examples=[Decimal("1000")])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class IngredientCreateRequest(BaseModel):
    """Request to create a new ingredient."""

    name: str = Field(..., min_length=1, max_length=100, examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str = Field("kg", examples=["kg"])
    cost_per_unit: Decimal = Field(..., examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])


class IngredientUpdateRequest(BaseModel):
    """Request to update an ingredient."""

    name: str | None = Field(None, min_length=1, max_length=100, examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str | None = Field(None, examples=["kg"])
    cost_per_unit: Decimal | None = Field(None, examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])


class IngredientResponse(BaseModel):
    """Ingredient response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    name: str = Field(..., examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str = Field(..., examples=["kg"])
    cost_per_unit: Decimal = Field(..., examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WarehouseCreateRequest(BaseModel):
    """Request to create a new warehouse."""

    code: str = Field(..., min_length=1, max_length=50, examples=["WH001"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Main Warehouse"])
    branch_id: str = Field(..., examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])


class WarehouseResponse(BaseModel):
    """Warehouse response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["WH001"])
    name: str = Field(..., examples=["Main Warehouse"])
    branch_id: str = Field(..., examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WarehouseUpdateRequest(BaseModel):
    """Request to update a warehouse."""

    code: str | None = Field(None, min_length=1, max_length=50, examples=["WH001"])
    name: str | None = Field(None, min_length=1, max_length=100, examples=["Main Warehouse"])
    branch_id: str | None = Field(None, examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])


class RecipeCreateRequest(BaseModel):
    """Request to create a new recipe (BOM)."""

    menu_item_id: str = Field(..., examples=["menu-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity_per_portion: Decimal = Field(..., examples=[Decimal("0.2")])
    unit: str = Field(..., examples=["kg"])
    version: int = Field(1, examples=[1])
    is_active: bool = Field(True, examples=[True])


class RecipeUpdateRequest(BaseModel):
    """Request to update a recipe."""

    menu_item_id: str | None = Field(None, examples=["menu-123"])
    ingredient_id: str | None = Field(None, examples=["ingredient-123"])
    quantity_per_portion: Decimal | None = Field(None, examples=[Decimal("0.2")])
    unit: str | None = Field(None, examples=["kg"])
    version: int | None = Field(None, examples=[1])
    is_active: bool | None = Field(None, examples=[True])


class RecipeResponse(BaseModel):
    """Recipe response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    menu_item_id: str = Field(..., examples=["menu-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity_per_portion: Decimal = Field(..., examples=[Decimal("0.2")])
    unit: str = Field(..., examples=["kg"])
    version: int = Field(..., examples=[1])
    is_active: bool = Field(..., examples=[True])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StockReceiptCreateRequest(BaseModel):
    """Request to create a new stock receipt."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    document_number: str = Field(..., examples=["GRN-2024-001"])
    supplier_name: str = Field(..., examples=["Fresh Produce Co."])
    lot_number: str = Field(..., examples=["LOT-2024-001"])
    quantity_received: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    unit_cost: Decimal = Field(..., examples=[Decimal("25000")])
    notes: str | None = Field(None, examples=["Good quality"])


class StockReceiptResponse(BaseModel):
    """Stock receipt response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    document_number: str = Field(..., examples=["GRN-2024-001"])
    supplier_name: str = Field(..., examples=["Fresh Produce Co."])
    lot_number: str = Field(..., examples=["LOT-2024-001"])
    quantity_received: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    unit_cost: Decimal = Field(..., examples=[Decimal("25000")])
    notes: str | None = Field(None, examples=["Good quality"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StockIssueCreateRequest(BaseModel):
    """Request to create a new stock issue."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    reference_type: str = Field(..., examples=["order"])
    reference_id: str = Field(..., examples=["order-123"])
    quantity_issued: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["For order #123"])


class StockIssueResponse(BaseModel):
    """Stock issue response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    reference_type: str = Field(..., examples=["order"])
    reference_id: str = Field(..., examples=["order-123"])
    quantity_issued: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["For order #123"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StocktakeCreateRequest(BaseModel):
    """Request to create a new stocktake."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    counted_quantity: Decimal = Field(..., examples=[Decimal("95")])
    book_quantity: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["Minor variance"])


class StocktakeResponse(BaseModel):
    """Stocktake response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    counted_quantity: Decimal = Field(..., examples=[Decimal("95")])
    book_quantity: Decimal = Field(..., examples=[Decimal("100")])
    variance: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    status: str = Field(..., examples=["pending"])
    notes: str | None = Field(None, examples=["Minor variance"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StockAdjustmentCreateRequest(BaseModel):
    """Request to create a new stock adjustment."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    stocktake_id: str | None = Field(None, examples=["stocktake-123"])
    quantity_before: Decimal = Field(..., examples=[Decimal("100")])
    quantity_after: Decimal = Field(..., examples=[Decimal("95")])
    adjustment_quantity: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    reason: str = Field(..., examples=["stocktake_variance"])
    notes: str | None = Field(None, examples=["Approved by manager"])


class StockAdjustmentResponse(BaseModel):
    """Stock adjustment response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    stocktake_id: str | None = Field(None, examples=["stocktake-123"])
    quantity_before: Decimal = Field(..., examples=[Decimal("100")])
    quantity_after: Decimal = Field(..., examples=[Decimal("95")])
    adjustment_quantity: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    reason: str = Field(..., examples=["stocktake_variance"])
    notes: str | None = Field(None, examples=["Approved by manager"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class InventoryLedgerResponse(BaseModel):
    """Inventory ledger response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    movement_type: str = Field(..., examples=["receipt"])
    reference_type: str = Field(..., examples=["stock_receipt"])
    reference_id: str = Field(..., examples=["receipt-123"])
    quantity_change: Decimal = Field(..., examples=[Decimal("100")])
    quantity_before: Decimal = Field(..., examples=[Decimal("0")])
    quantity_after: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["Initial stock"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class HoldCreateRequest(BaseModel):
    """Request to create a new hold."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    order_id: str = Field(..., examples=["order-123"])
    quantity_held: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    expires_at: datetime = Field(..., examples=["2024-12-31T23:59:59Z"])


class HoldResponse(BaseModel):
    """Hold response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    order_id: str = Field(..., examples=["order-123"])
    quantity_held: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    status: str = Field(..., examples=["active"])
    expires_at: datetime
    confirmed_at: datetime | None = None
    consumed_at: datetime | None = None
    released_at: datetime | None = None
    notes: str | None = Field(None, examples=["Hold for order #123"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class HoldConfirmRequest(BaseModel):
    """Request to confirm a hold."""

    hold_id: str = Field(..., examples=["hold-123"])


class HoldReleaseRequest(BaseModel):
    """Request to release a hold."""

    hold_id: str = Field(..., examples=["hold-123"])
    reason: str = Field(..., examples=["payment_failed"])


class HoldConsumeRequest(BaseModel):
    """Request to consume a hold."""

    hold_id: str = Field(..., examples=["hold-123"])
