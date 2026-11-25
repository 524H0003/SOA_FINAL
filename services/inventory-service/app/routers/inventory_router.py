"""Inventory service routers."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.hold.hold_confirm_request import HoldConfirmRequest
from app.schemas.hold.hold_consume_request import HoldConsumeRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_release_request import HoldReleaseRequest
from app.schemas.hold.hold_response import HoldResponse
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.ingredient.ingredient_response import IngredientResponse
from app.schemas.ingredient.ingredient_update_request import IngredientUpdateRequest
from app.schemas.inventory.inventory_ledger_response import InventoryLedgerResponse
from app.schemas.inventory.inventory_response import InventoryResponse
from app.schemas.inventory.inventory_schemas import InventoryCreateRequest
from app.schemas.inventory.inventory_update_request import InventoryUpdateRequest
from app.schemas.recipe.recipe_create_request import RecipeCreateRequest
from app.schemas.recipe.recipe_response import RecipeResponse
from app.schemas.recipe.recipe_update_request import RecipeUpdateRequest
from app.schemas.stock.stock_adjustment_create_request import StockAdjustmentCreateRequest
from app.schemas.stock.stock_adjustment_response import StockAdjustmentResponse
from app.schemas.stock.stock_issue_create_request import StockIssueCreateRequest
from app.schemas.stock.stock_issue_response import StockIssueResponse
from app.schemas.stock.stock_receipt_create_request import StockReceiptCreateRequest
from app.schemas.stock.stock_receipt_response import StockReceiptResponse
from app.schemas.stock.stocktake_create_request import StocktakeCreateRequest
from app.schemas.stock.stocktake_response import StocktakeResponse
from app.schemas.warehouse.warehouse_create_request import WarehouseCreateRequest
from app.schemas.warehouse.warehouse_response import WarehouseResponse
from app.schemas.warehouse.warehouse_update_request import WarehouseUpdateRequest
from app.services.hold.hold_service import HoldService
from app.services.ingredient.ingredient_service import IngredientService
from app.services.inventory.inventory_ledger_service import InventoryLedgerService
from app.services.inventory.inventory_service import InventoryService
from app.services.recipe.recipe_service import RecipeService
from app.services.stock.stock_adjustment_service import StockAdjustmentService
from app.services.stock.stock_issue_service import StockIssueService
from app.services.stock.stock_receipt_service import StockReceiptService
from app.services.stock.stocktake_service import StocktakeService
from app.services.warehouse.warehouse_service import WarehouseService

# Warehouse router
warehouse_router = APIRouter(prefix="/warehouses", tags=["Warehouses"])


@warehouse_router.post("", response_model=WarehouseResponse, status_code=status.HTTP_201_CREATED)
def create_warehouse(
    request: WarehouseCreateRequest, db: Session = Depends(get_db)
) -> WarehouseResponse:
    """Create a new warehouse."""
    service = WarehouseService(db)
    existing = service.get_warehouse_by_code(request.code)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Warehouse with code {request.code} already exists",
        )
    warehouse = service.create_warehouse(request)
    return WarehouseResponse.model_validate(warehouse)


@warehouse_router.get("", response_model=list[WarehouseResponse])
def list_warehouses(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[WarehouseResponse]:
    """List all warehouses."""
    service = WarehouseService(db)
    warehouses = service.list_warehouses(skip, limit)
    return [WarehouseResponse.model_validate(w) for w in warehouses]


@warehouse_router.get("/{warehouse_id}", response_model=WarehouseResponse)
def get_warehouse(warehouse_id: str, db: Session = Depends(get_db)) -> WarehouseResponse:
    """Get warehouse by ID."""
    service = WarehouseService(db)
    warehouse = service.get_warehouse(warehouse_id)
    if not warehouse:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")
    return WarehouseResponse.model_validate(warehouse)


@warehouse_router.put("/{warehouse_id}", response_model=WarehouseResponse)
def update_warehouse(
    warehouse_id: str,
    request: WarehouseUpdateRequest,
    db: Session = Depends(get_db),
) -> WarehouseResponse:
    """Update warehouse."""
    service = WarehouseService(db)
    warehouse = service.get_warehouse(warehouse_id)
    if not warehouse:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")
    updates: dict[str, object] = {}
    if request.code is not None:
        updates["code"] = request.code
    if request.name is not None:
        updates["name"] = request.name
    if request.branch_id is not None:
        updates["branch_id"] = request.branch_id
    if request.description is not None:
        updates["description"] = request.description
    updated = service.update_warehouse(warehouse_id, **updates)
    return WarehouseResponse.model_validate(updated)


@warehouse_router.delete("/{warehouse_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_warehouse(warehouse_id: str, db: Session = Depends(get_db)) -> None:
    """Delete warehouse."""
    service = WarehouseService(db)
    if not service.delete_warehouse(warehouse_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Warehouse not found")


# Ingredient router
ingredient_router = APIRouter(prefix="/ingredients", tags=["Ingredients"])


@ingredient_router.post("", response_model=IngredientResponse, status_code=status.HTTP_201_CREATED)
def create_ingredient(
    request: IngredientCreateRequest, db: Session = Depends(get_db)
) -> IngredientResponse:
    """Create a new ingredient."""
    service = IngredientService(db)
    existing = service.get_ingredient_by_name(request.name)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ingredient with name {request.name} already exists",
        )
    ingredient = service.create_ingredient(request)
    return IngredientResponse.model_validate(ingredient)


@ingredient_router.get("", response_model=list[IngredientResponse])
def list_ingredients(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[IngredientResponse]:
    """List all ingredients."""
    service = IngredientService(db)
    ingredients = service.list_ingredients(skip, limit)
    return [IngredientResponse.model_validate(i) for i in ingredients]


@ingredient_router.get("/{ingredient_id}", response_model=IngredientResponse)
def get_ingredient(ingredient_id: str, db: Session = Depends(get_db)) -> IngredientResponse:
    """Get ingredient by ID."""
    service = IngredientService(db)
    ingredient = service.get_ingredient(ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found")
    return IngredientResponse.model_validate(ingredient)


@ingredient_router.put("/{ingredient_id}", response_model=IngredientResponse)
def update_ingredient(
    ingredient_id: str,
    request: IngredientUpdateRequest,
    db: Session = Depends(get_db),
) -> IngredientResponse:
    """Update ingredient."""
    service = IngredientService(db)
    ingredient = service.get_ingredient(ingredient_id)
    if not ingredient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found")
    updates: dict[str, object] = {}
    if request.name is not None:
        updates["name"] = request.name
    if request.description is not None:
        updates["description"] = request.description
    if request.unit is not None:
        updates["unit"] = request.unit
    if request.cost_per_unit is not None:
        updates["cost_per_unit"] = request.cost_per_unit
    if request.supplier_id is not None:
        updates["supplier_id"] = request.supplier_id
    updated = service.update_ingredient(ingredient_id, **updates)
    return IngredientResponse.model_validate(updated)


@ingredient_router.delete("/{ingredient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ingredient(ingredient_id: str, db: Session = Depends(get_db)) -> None:
    """Delete ingredient."""
    service = IngredientService(db)
    if not service.delete_ingredient(ingredient_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found")


# Inventory router
inventory_router = APIRouter(prefix="/inventories", tags=["Inventories"])


@inventory_router.post("", response_model=InventoryResponse, status_code=status.HTTP_201_CREATED)
def create_inventory(
    request: InventoryCreateRequest, db: Session = Depends(get_db)
) -> InventoryResponse:
    """Create a new inventory record."""
    service = InventoryService(db)
    existing = service.get_inventory_by_warehouse_ingredient(
        request.warehouse_id, request.ingredient_id
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Inventory for this warehouse and ingredient already exists",
        )
    inventory = service.create_inventory(request)
    return InventoryResponse.model_validate(inventory)


@inventory_router.get("", response_model=list[InventoryResponse])
def list_inventories(
    warehouse_id: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[InventoryResponse]:
    """List all inventories."""
    service = InventoryService(db)
    if warehouse_id:
        inventories = service.list_inventories_by_warehouse(warehouse_id, skip, limit)
    else:
        inventories = service.list_inventories(skip, limit)
    return [InventoryResponse.model_validate(inv) for inv in inventories]


@inventory_router.get("/{inventory_id}", response_model=InventoryResponse)
def get_inventory(inventory_id: str, db: Session = Depends(get_db)) -> InventoryResponse:
    """Get inventory by ID."""
    service = InventoryService(db)
    inventory = service.get_inventory(inventory_id)
    if not inventory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")
    return InventoryResponse.model_validate(inventory)


@inventory_router.put("/{inventory_id}", response_model=InventoryResponse)
def update_inventory(
    inventory_id: str,
    request: InventoryUpdateRequest,
    db: Session = Depends(get_db),
) -> InventoryResponse:
    """Update inventory record."""
    service = InventoryService(db)
    inventory = service.get_inventory(inventory_id)
    if not inventory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")
    updates: dict[str, object] = {}
    if request.quantity is not None:
        updates["quantity"] = request.quantity
    if request.unit is not None:
        updates["unit"] = request.unit
    if request.min_threshold is not None:
        updates["min_threshold"] = request.min_threshold
    if request.max_threshold is not None:
        updates["max_threshold"] = request.max_threshold
    updated = service.update_inventory(inventory_id, **updates)
    return InventoryResponse.model_validate(updated)


@inventory_router.delete("/{inventory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inventory(inventory_id: str, db: Session = Depends(get_db)) -> None:
    """Delete inventory record."""
    service = InventoryService(db)
    if not service.delete_inventory(inventory_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory not found")


# Recipe router
recipe_router = APIRouter(prefix="/recipes", tags=["Recipes"])


@recipe_router.post("", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def create_recipe(request: RecipeCreateRequest, db: Session = Depends(get_db)) -> RecipeResponse:
    """Create a new recipe."""
    service = RecipeService(db)
    recipe = service.create_recipe(request)
    return RecipeResponse.model_validate(recipe)


@recipe_router.get("", response_model=list[RecipeResponse])
def list_recipes(
    menu_item_id: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[RecipeResponse]:
    """List all recipes."""
    service = RecipeService(db)
    if menu_item_id:
        recipes = service.get_recipes_by_menu_item(menu_item_id)
    else:
        recipes = service.list_recipes(skip, limit)
    return [RecipeResponse.model_validate(r) for r in recipes]


@recipe_router.get("/{recipe_id}", response_model=RecipeResponse)
def get_recipe(recipe_id: str, db: Session = Depends(get_db)) -> RecipeResponse:
    """Get recipe by ID."""
    service = RecipeService(db)
    recipe = service.get_recipe(recipe_id)
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    return RecipeResponse.model_validate(recipe)


@recipe_router.put("/{recipe_id}", response_model=RecipeResponse)
def update_recipe(
    recipe_id: str,
    request: RecipeUpdateRequest,
    db: Session = Depends(get_db),
) -> RecipeResponse:
    """Update recipe."""
    service = RecipeService(db)
    recipe = service.get_recipe(recipe_id)
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    updates: dict[str, object] = {}
    if request.menu_item_id is not None:
        updates["menu_item_id"] = request.menu_item_id
    if request.ingredient_id is not None:
        updates["ingredient_id"] = request.ingredient_id
    if request.quantity_per_portion is not None:
        updates["quantity_per_portion"] = request.quantity_per_portion
    if request.unit is not None:
        updates["unit"] = request.unit
    if request.version is not None:
        updates["version"] = request.version
    if request.is_active is not None:
        updates["is_active"] = request.is_active
    updated = service.update_recipe(recipe_id, **updates)
    return RecipeResponse.model_validate(updated)


@recipe_router.delete("/{recipe_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recipe(recipe_id: str, db: Session = Depends(get_db)) -> None:
    """Delete recipe."""
    service = RecipeService(db)
    if not service.delete_recipe(recipe_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")


# Stock Receipt router
stock_receipt_router = APIRouter(prefix="/stock-receipts", tags=["Stock Receipts"])


@stock_receipt_router.post(
    "", response_model=StockReceiptResponse, status_code=status.HTTP_201_CREATED
)
def create_stock_receipt(
    request: StockReceiptCreateRequest, db: Session = Depends(get_db)
) -> StockReceiptResponse:
    """Create a new stock receipt."""
    service = StockReceiptService(db)
    receipt = service.create_stock_receipt(request)
    return StockReceiptResponse.model_validate(receipt)


@stock_receipt_router.get("", response_model=list[StockReceiptResponse])
def list_stock_receipts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[StockReceiptResponse]:
    """List all stock receipts."""
    service = StockReceiptService(db)
    receipts = service.list_stock_receipts(skip, limit)
    return [StockReceiptResponse.model_validate(r) for r in receipts]


@stock_receipt_router.get("/{receipt_id}", response_model=StockReceiptResponse)
def get_stock_receipt(receipt_id: str, db: Session = Depends(get_db)) -> StockReceiptResponse:
    """Get stock receipt by ID."""
    service = StockReceiptService(db)
    receipt = service.get_stock_receipt(receipt_id)
    if not receipt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock receipt not found")
    return StockReceiptResponse.model_validate(receipt)


# Stock Issue router
stock_issue_router = APIRouter(prefix="/stock-issues", tags=["Stock Issues"])


@stock_issue_router.post("", response_model=StockIssueResponse, status_code=status.HTTP_201_CREATED)
def create_stock_issue(
    request: StockIssueCreateRequest, db: Session = Depends(get_db)
) -> StockIssueResponse:
    """Create a new stock issue."""
    service = StockIssueService(db)
    issue = service.create_stock_issue(request)
    return StockIssueResponse.model_validate(issue)


@stock_issue_router.get("", response_model=list[StockIssueResponse])
def list_stock_issues(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[StockIssueResponse]:
    """List all stock issues."""
    service = StockIssueService(db)
    issues = service.list_stock_issues(skip, limit)
    return [StockIssueResponse.model_validate(i) for i in issues]


@stock_issue_router.get("/{issue_id}", response_model=StockIssueResponse)
def get_stock_issue(issue_id: str, db: Session = Depends(get_db)) -> StockIssueResponse:
    """Get stock issue by ID."""
    service = StockIssueService(db)
    issue = service.get_stock_issue(issue_id)
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock issue not found")
    return StockIssueResponse.model_validate(issue)


# Stocktake router
stocktake_router = APIRouter(prefix="/stocktakes", tags=["Stocktakes"])


@stocktake_router.post("", response_model=StocktakeResponse, status_code=status.HTTP_201_CREATED)
def create_stocktake(
    request: StocktakeCreateRequest, db: Session = Depends(get_db)
) -> StocktakeResponse:
    """Create a new stocktake."""
    service = StocktakeService(db)
    stocktake = service.create_stocktake(request)
    return StocktakeResponse.model_validate(stocktake)


@stocktake_router.get("", response_model=list[StocktakeResponse])
def list_stocktakes(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[StocktakeResponse]:
    """List all stocktakes."""
    service = StocktakeService(db)
    stocktakes = service.list_stocktakes(skip, limit)
    return [StocktakeResponse.model_validate(s) for s in stocktakes]


@stocktake_router.get("/{stocktake_id}", response_model=StocktakeResponse)
def get_stocktake(stocktake_id: str, db: Session = Depends(get_db)) -> StocktakeResponse:
    """Get stocktake by ID."""
    service = StocktakeService(db)
    stocktake = service.get_stocktake(stocktake_id)
    if not stocktake:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stocktake not found")
    return StocktakeResponse.model_validate(stocktake)


@stocktake_router.post("/{stocktake_id}/approve", response_model=StocktakeResponse)
def approve_stocktake(stocktake_id: str, db: Session = Depends(get_db)) -> StocktakeResponse:
    """Approve a stocktake."""
    service = StocktakeService(db)
    stocktake = service.approve_stocktake(stocktake_id)
    if not stocktake:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stocktake not found or not pending",
        )
    return StocktakeResponse.model_validate(stocktake)


@stocktake_router.post("/{stocktake_id}/reject", response_model=StocktakeResponse)
def reject_stocktake(stocktake_id: str, db: Session = Depends(get_db)) -> StocktakeResponse:
    """Reject a stocktake."""
    service = StocktakeService(db)
    stocktake = service.reject_stocktake(stocktake_id)
    if not stocktake:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stocktake not found or not pending",
        )
    return StocktakeResponse.model_validate(stocktake)


# Stock Adjustment router
stock_adjustment_router = APIRouter(prefix="/stock-adjustments", tags=["Stock Adjustments"])


@stock_adjustment_router.post(
    "", response_model=StockAdjustmentResponse, status_code=status.HTTP_201_CREATED
)
def create_stock_adjustment(
    request: StockAdjustmentCreateRequest, db: Session = Depends(get_db)
) -> StockAdjustmentResponse:
    """Create a new stock adjustment."""
    service = StockAdjustmentService(db)
    adjustment = service.create_stock_adjustment(request)
    return StockAdjustmentResponse.model_validate(adjustment)


@stock_adjustment_router.get("", response_model=list[StockAdjustmentResponse])
def list_stock_adjustments(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[StockAdjustmentResponse]:
    """List all stock adjustments."""
    service = StockAdjustmentService(db)
    adjustments = service.list_stock_adjustments(skip, limit)
    return [StockAdjustmentResponse.model_validate(a) for a in adjustments]


@stock_adjustment_router.get(
    "/{adjustment_id}",
    response_model=StockAdjustmentResponse,
)
def get_stock_adjustment(
    adjustment_id: str, db: Session = Depends(get_db)
) -> StockAdjustmentResponse:
    """Get stock adjustment by ID."""
    service = StockAdjustmentService(db)
    adjustment = service.get_stock_adjustment(adjustment_id)
    if not adjustment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Stock adjustment not found"
        )
    return StockAdjustmentResponse.model_validate(adjustment)


# Inventory Ledger router
inventory_ledger_router = APIRouter(prefix="/inventory-ledger", tags=["Inventory Ledger"])


@inventory_ledger_router.get("", response_model=list[InventoryLedgerResponse])
def list_inventory_ledger(
    warehouse_id: str | None = None,
    ingredient_id: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[InventoryLedgerResponse]:
    """List inventory ledger entries."""
    service = InventoryLedgerService(db)
    entries = service.list_ledger_entries(warehouse_id, ingredient_id, skip, limit)
    return [InventoryLedgerResponse.model_validate(e) for e in entries]


@inventory_ledger_router.get("/{entry_id}", response_model=InventoryLedgerResponse)
def get_inventory_ledger(entry_id: str, db: Session = Depends(get_db)) -> InventoryLedgerResponse:
    """Get inventory ledger entry by ID."""
    service = InventoryLedgerService(db)
    entry = service.get_ledger_entry(entry_id)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ledger entry not found")
    return InventoryLedgerResponse.model_validate(entry)


# Hold router
hold_router = APIRouter(prefix="/holds", tags=["Holds"])


@hold_router.post("", response_model=HoldResponse, status_code=status.HTTP_201_CREATED)
def create_hold(request: HoldCreateRequest, db: Session = Depends(get_db)) -> HoldResponse:
    """Create a new hold."""
    service = HoldService(db)
    try:
        hold = service.create_hold(request)
        return HoldResponse.model_validate(hold)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@hold_router.get("", response_model=list[HoldResponse])
def list_holds(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> list[HoldResponse]:
    """List all holds."""
    service = HoldService(db)
    holds = service.list_holds(skip, limit)
    return [HoldResponse.model_validate(h) for h in holds]


@hold_router.get("/{hold_id}", response_model=HoldResponse)
def get_hold(hold_id: str, db: Session = Depends(get_db)) -> HoldResponse:
    """Get hold by ID."""
    service = HoldService(db)
    hold = service.get_hold(hold_id)
    if not hold:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hold not found")
    return HoldResponse.model_validate(hold)


@hold_router.get("/order/{order_id}", response_model=list[HoldResponse])
def get_holds_by_order(order_id: str, db: Session = Depends(get_db)) -> list[HoldResponse]:
    """Get all holds for an order."""
    service = HoldService(db)
    holds = service.get_holds_by_order(order_id)
    return [HoldResponse.model_validate(h) for h in holds]


@hold_router.post("/{hold_id}/confirm", response_model=HoldResponse)
def confirm_hold(
    hold_id: str, request: HoldConfirmRequest, db: Session = Depends(get_db)
) -> HoldResponse:
    """Confirm a hold."""
    service = HoldService(db)
    request.hold_id = hold_id
    hold = service.confirm_hold(request)
    if not hold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hold not found or not active",
        )
    return HoldResponse.model_validate(hold)


@hold_router.post("/{hold_id}/release", response_model=HoldResponse)
def release_hold(
    hold_id: str, request: HoldReleaseRequest, db: Session = Depends(get_db)
) -> HoldResponse:
    """Release a hold."""
    service = HoldService(db)
    request.hold_id = hold_id
    hold = service.release_hold(request)
    if not hold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hold not found or not active/pending",
        )
    return HoldResponse.model_validate(hold)


@hold_router.post("/{hold_id}/consume", response_model=HoldResponse)
def consume_hold(
    hold_id: str, request: HoldConsumeRequest, db: Session = Depends(get_db)
) -> HoldResponse:
    """Consume a hold."""
    service = HoldService(db)
    request.hold_id = hold_id
    hold = service.consume_hold(request)
    if not hold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hold not found or not payment_pending",
        )
    return HoldResponse.model_validate(hold)


@hold_router.post("/expire", response_model=dict[str, int])
def expire_holds(db: Session = Depends(get_db)) -> dict[str, int]:
    """Expire holds that have passed their expiry time."""
    service = HoldService(db)
    count = service.expire_holds()
    return {"expired_count": count}
