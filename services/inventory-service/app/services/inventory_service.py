"""Inventory service layer."""

from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.hold import Hold, HoldStatus
from app.models.ingredient import Ingredient
from app.models.inventory import Inventory
from app.models.inventory_ledger import InventoryLedger
from app.models.recipe import Recipe
from app.models.stock_adjustment import StockAdjustment
from app.models.stock_issue import StockIssue
from app.models.stock_receipt import StockReceipt
from app.models.stocktake import Stocktake
from app.models.warehouse import Warehouse
from app.schemas.inventory_schemas import (
    HoldConfirmRequest,
    HoldConsumeRequest,
    HoldCreateRequest,
    HoldReleaseRequest,
    IngredientCreateRequest,
    InventoryCreateRequest,
    RecipeCreateRequest,
    StockAdjustmentCreateRequest,
    StockIssueCreateRequest,
    StockReceiptCreateRequest,
    StocktakeCreateRequest,
    WarehouseCreateRequest,
)


class WarehouseService:
    """Service for warehouse operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_warehouse(self, request: WarehouseCreateRequest) -> Warehouse:
        """Create a new warehouse."""
        warehouse = Warehouse(
            code=request.code,
            name=request.name,
            branch_id=request.branch_id,
            description=request.description,
        )
        self.db.add(warehouse)
        self.db.commit()
        self.db.refresh(warehouse)
        return warehouse

    def get_warehouse(self, warehouse_id: str) -> Warehouse | None:
        """Get warehouse by ID."""
        return self.db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()

    def get_warehouse_by_code(self, code: str) -> Warehouse | None:
        """Get warehouse by code."""
        return self.db.query(Warehouse).filter(Warehouse.code == code).first()

    def list_warehouses(self, skip: int = 0, limit: int = 100) -> list[Warehouse]:
        """List all warehouses with pagination."""
        return self.db.query(Warehouse).offset(skip).limit(limit).all()

    def update_warehouse(
        self, warehouse_id: str, **kwargs: object
    ) -> Warehouse | None:
        """Update warehouse fields."""
        warehouse = self.get_warehouse(warehouse_id)
        if warehouse:
            for key, value in kwargs.items():
                if hasattr(warehouse, key):
                    setattr(warehouse, key, value)
            self.db.commit()
            self.db.refresh(warehouse)
        return warehouse

    def delete_warehouse(self, warehouse_id: str) -> bool:
        """Delete warehouse."""
        warehouse = self.get_warehouse(warehouse_id)
        if warehouse:
            self.db.delete(warehouse)
            self.db.commit()
            return True
        return False


class IngredientService:
    """Service for ingredient operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_ingredient(self, request: IngredientCreateRequest) -> Ingredient:
        """Create a new ingredient."""
        ingredient = Ingredient(
            name=request.name,
            description=request.description,
            unit=request.unit,
            cost_per_unit=request.cost_per_unit,
            supplier_id=request.supplier_id,
        )
        self.db.add(ingredient)
        self.db.commit()
        self.db.refresh(ingredient)
        return ingredient

    def get_ingredient(self, ingredient_id: str) -> Ingredient | None:
        """Get ingredient by ID."""
        return self.db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()

    def get_ingredient_by_name(self, name: str) -> Ingredient | None:
        """Get ingredient by name."""
        return self.db.query(Ingredient).filter(Ingredient.name == name).first()

    def list_ingredients(self, skip: int = 0, limit: int = 100) -> list[Ingredient]:
        """List all ingredients with pagination."""
        return self.db.query(Ingredient).offset(skip).limit(limit).all()

    def update_ingredient(
        self, ingredient_id: str, **kwargs: object
    ) -> Ingredient | None:
        """Update ingredient fields."""
        ingredient = self.get_ingredient(ingredient_id)
        if ingredient:
            for key, value in kwargs.items():
                if hasattr(ingredient, key):
                    setattr(ingredient, key, value)
            self.db.commit()
            self.db.refresh(ingredient)
        return ingredient

    def delete_ingredient(self, ingredient_id: str) -> bool:
        """Delete ingredient."""
        ingredient = self.get_ingredient(ingredient_id)
        if ingredient:
            self.db.delete(ingredient)
            self.db.commit()
            return True
        return False


class InventoryService:
    """Service for inventory operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_inventory(self, request: InventoryCreateRequest) -> Inventory:
        """Create a new inventory record."""
        inventory = Inventory(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            quantity=request.quantity,
            unit=request.unit,
            min_threshold=request.min_threshold,
            max_threshold=request.max_threshold,
        )
        self.db.add(inventory)
        self.db.commit()
        self.db.refresh(inventory)
        return inventory

    def get_inventory(self, inventory_id: str) -> Inventory | None:
        """Get inventory by ID."""
        return self.db.query(Inventory).filter(Inventory.id == inventory_id).first()

    def get_inventory_by_warehouse_ingredient(
        self, warehouse_id: str, ingredient_id: str
    ) -> Inventory | None:
        """Get inventory by warehouse and ingredient."""
        return (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == warehouse_id,
                Inventory.ingredient_id == ingredient_id,
            )
            .first()
        )

    def list_inventories(self, skip: int = 0, limit: int = 100) -> list[Inventory]:
        """List all inventories with pagination."""
        return self.db.query(Inventory).offset(skip).limit(limit).all()

    def list_inventories_by_warehouse(
        self, warehouse_id: str, skip: int = 0, limit: int = 100
    ) -> list[Inventory]:
        """List inventories by warehouse."""
        return (
            self.db.query(Inventory)
            .filter(Inventory.warehouse_id == warehouse_id)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def update_quantity(
        self, inventory_id: str, quantity: Decimal
    ) -> Inventory | None:
        """Update inventory quantity."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            inventory.quantity = quantity
            self.db.commit()
            self.db.refresh(inventory)
        return inventory

    def update_inventory(
        self, inventory_id: str, **kwargs: object
    ) -> Inventory | None:
        """Update inventory record."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            for key, value in kwargs.items():
                if hasattr(inventory, key):
                    setattr(inventory, key, value)
            self.db.commit()
            self.db.refresh(inventory)
        return inventory

    def reserve_quantity(
        self, warehouse_id: str, ingredient_id: str, quantity: Decimal
    ) -> Inventory | None:
        """Reserve quantity for a hold."""
        inventory = self.get_inventory_by_warehouse_ingredient(
            warehouse_id, ingredient_id
        )
        if inventory and inventory.quantity - inventory.reserved_quantity >= quantity:
            inventory.reserved_quantity += quantity
            self.db.commit()
            self.db.refresh(inventory)
            return inventory
        return None

    def release_quantity(
        self, warehouse_id: str, ingredient_id: str, quantity: Decimal
    ) -> Inventory | None:
        """Release reserved quantity."""
        inventory = self.get_inventory_by_warehouse_ingredient(
            warehouse_id, ingredient_id
        )
        if inventory and inventory.reserved_quantity >= quantity:
            inventory.reserved_quantity -= quantity
            self.db.commit()
            self.db.refresh(inventory)
            return inventory
        return None

    def consume_quantity(
        self, warehouse_id: str, ingredient_id: str, quantity: Decimal
    ) -> Inventory | None:
        """Consume reserved quantity (move from reserved to consumed)."""
        inventory = self.get_inventory_by_warehouse_ingredient(
            warehouse_id, ingredient_id
        )
        if inventory and inventory.reserved_quantity >= quantity:
            inventory.reserved_quantity -= quantity
            inventory.quantity -= quantity
            self.db.commit()
            self.db.refresh(inventory)
            return inventory
        return None

    def delete_inventory(self, inventory_id: str) -> bool:
        """Delete inventory record."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            self.db.delete(inventory)
            self.db.commit()
            return True
        return False


class RecipeService:
    """Service for recipe (BOM) operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_recipe(self, request: RecipeCreateRequest) -> Recipe:
        """Create a new recipe."""
        recipe = Recipe(
            menu_item_id=request.menu_item_id,
            ingredient_id=request.ingredient_id,
            quantity_per_portion=request.quantity_per_portion,
            unit=request.unit,
            version=request.version,
            is_active=request.is_active,
        )
        self.db.add(recipe)
        self.db.commit()
        self.db.refresh(recipe)
        return recipe

    def get_recipe(self, recipe_id: str) -> Recipe | None:
        """Get recipe by ID."""
        return self.db.query(Recipe).filter(Recipe.id == recipe_id).first()

    def get_recipes_by_menu_item(self, menu_item_id: str) -> list[Recipe]:
        """Get all recipes for a menu item."""
        return (
            self.db.query(Recipe)
            .filter(Recipe.menu_item_id == menu_item_id, Recipe.is_active)
            .all()
        )

    def list_recipes(self, skip: int = 0, limit: int = 100) -> list[Recipe]:
        """List all recipes with pagination."""
        return self.db.query(Recipe).offset(skip).limit(limit).all()

    def update_recipe(self, recipe_id: str, **kwargs: object) -> Recipe | None:
        """Update recipe fields."""
        recipe = self.get_recipe(recipe_id)
        if recipe:
            for key, value in kwargs.items():
                if hasattr(recipe, key):
                    setattr(recipe, key, value)
            self.db.commit()
            self.db.refresh(recipe)
        return recipe

    def delete_recipe(self, recipe_id: str) -> bool:
        """Delete recipe."""
        recipe = self.get_recipe(recipe_id)
        if recipe:
            self.db.delete(recipe)
            self.db.commit()
            return True
        return False


class StockReceiptService:
    """Service for stock receipt operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stock_receipt(self, request: StockReceiptCreateRequest) -> StockReceipt:
        """Create a new stock receipt and update inventory."""
        # Create receipt
        receipt = StockReceipt(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            document_number=request.document_number,
            supplier_name=request.supplier_name,
            lot_number=request.lot_number,
            quantity_received=request.quantity_received,
            unit=request.unit,
            unit_cost=request.unit_cost,
            notes=request.notes,
        )
        self.db.add(receipt)
        self.db.flush()  # Flush to get receipt.id

        # Update inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if not inventory:
            inventory = Inventory(
                warehouse_id=request.warehouse_id,
                ingredient_id=request.ingredient_id,
                quantity=request.quantity_received,
                unit=request.unit,
            )
            self.db.add(inventory)
        else:
            inventory.quantity += request.quantity_received

        # Create ledger entry
        quantity_before = inventory.quantity - request.quantity_received
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="receipt",
            reference_type="stock_receipt",
            reference_id=receipt.id,
            quantity_change=request.quantity_received,
            quantity_before=quantity_before,
            quantity_after=inventory.quantity,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(receipt)
        return receipt

    def get_stock_receipt(self, receipt_id: str) -> StockReceipt | None:
        """Get stock receipt by ID."""
        return self.db.query(StockReceipt).filter(StockReceipt.id == receipt_id).first()

    def list_stock_receipts(
        self, skip: int = 0, limit: int = 100
    ) -> list[StockReceipt]:
        """List all stock receipts with pagination."""
        return self.db.query(StockReceipt).offset(skip).limit(limit).all()


class StockIssueService:
    """Service for stock issue operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stock_issue(self, request: StockIssueCreateRequest) -> StockIssue:
        """Create a new stock issue and update inventory."""
        # Create issue
        issue = StockIssue(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            reference_type=request.reference_type,
            reference_id=request.reference_id,
            quantity_issued=request.quantity_issued,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(issue)
        self.db.flush()  # Flush to get issue.id

        # Update inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if inventory:
            inventory.quantity -= request.quantity_issued
            quantity_before = inventory.quantity + request.quantity_issued
        else:
            quantity_before = request.quantity_issued
            inventory = Inventory(
                warehouse_id=request.warehouse_id,
                ingredient_id=request.ingredient_id,
                quantity=0,
                unit=request.unit,
            )
            self.db.add(inventory)

        # Create ledger entry
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="issue",
            reference_type="stock_issue",
            reference_id=issue.id,
            quantity_change=-request.quantity_issued,
            quantity_before=quantity_before,
            quantity_after=inventory.quantity,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(issue)
        return issue

    def get_stock_issue(self, issue_id: str) -> StockIssue | None:
        """Get stock issue by ID."""
        return self.db.query(StockIssue).filter(StockIssue.id == issue_id).first()

    def list_stock_issues(
        self, skip: int = 0, limit: int = 100
    ) -> list[StockIssue]:
        """List all stock issues with pagination."""
        return self.db.query(StockIssue).offset(skip).limit(limit).all()


class StocktakeService:
    """Service for stocktake operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stocktake(self, request: StocktakeCreateRequest) -> Stocktake:
        """Create a new stocktake."""
        variance = request.counted_quantity - request.book_quantity
        stocktake = Stocktake(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            counted_quantity=request.counted_quantity,
            book_quantity=request.book_quantity,
            variance=variance,
            unit=request.unit,
            status="pending",
            notes=request.notes,
        )
        self.db.add(stocktake)
        self.db.commit()
        self.db.refresh(stocktake)
        return stocktake

    def get_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Get stocktake by ID."""
        return self.db.query(Stocktake).filter(Stocktake.id == stocktake_id).first()

    def list_stocktakes(
        self, skip: int = 0, limit: int = 100
    ) -> list[Stocktake]:
        """List all stocktakes with pagination."""
        return self.db.query(Stocktake).offset(skip).limit(limit).all()

    def approve_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Approve a stocktake and create adjustment."""
        stocktake = self.get_stocktake(stocktake_id)
        if stocktake and stocktake.status == "pending":
            stocktake.status = "approved"
            self.db.commit()
            self.db.refresh(stocktake)
        return stocktake

    def reject_stocktake(self, stocktake_id: str) -> Stocktake | None:
        """Reject a stocktake."""
        stocktake = self.get_stocktake(stocktake_id)
        if stocktake and stocktake.status == "pending":
            stocktake.status = "rejected"
            self.db.commit()
            self.db.refresh(stocktake)
        return stocktake


class StockAdjustmentService:
    """Service for stock adjustment operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_stock_adjustment(
        self, request: StockAdjustmentCreateRequest
    ) -> StockAdjustment:
        """Create a new stock adjustment and update inventory."""
        # Create adjustment
        adjustment = StockAdjustment(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            stocktake_id=request.stocktake_id,
            quantity_before=request.quantity_before,
            quantity_after=request.quantity_after,
            adjustment_quantity=request.adjustment_quantity,
            unit=request.unit,
            reason=request.reason,
            notes=request.notes,
        )
        self.db.add(adjustment)
        self.db.flush()  # Flush to get adjustment.id

        # Update inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if inventory:
            inventory.quantity = request.quantity_after
        else:
            inventory = Inventory(
                warehouse_id=request.warehouse_id,
                ingredient_id=request.ingredient_id,
                quantity=request.quantity_after,
                unit=request.unit,
            )
            self.db.add(inventory)

        # Create ledger entry
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="adjustment",
            reference_type="stock_adjustment",
            reference_id=adjustment.id,
            quantity_change=request.adjustment_quantity,
            quantity_before=request.quantity_before,
            quantity_after=request.quantity_after,
            unit=request.unit,
            notes=request.notes,
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(adjustment)
        return adjustment

    def get_stock_adjustment(
        self, adjustment_id: str
    ) -> StockAdjustment | None:
        """Get stock adjustment by ID."""
        return (
            self.db.query(StockAdjustment)
            .filter(StockAdjustment.id == adjustment_id)
            .first()
        )

    def list_stock_adjustments(
        self, skip: int = 0, limit: int = 100
    ) -> list[StockAdjustment]:
        """List all stock adjustments with pagination."""
        return self.db.query(StockAdjustment).offset(skip).limit(limit).all()


class InventoryLedgerService:
    """Service for inventory ledger operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def get_ledger_entry(self, entry_id: str) -> InventoryLedger | None:
        """Get ledger entry by ID."""
        return (
            self.db.query(InventoryLedger)
            .filter(InventoryLedger.id == entry_id)
            .first()
        )

    def list_ledger_entries(
        self,
        warehouse_id: str | None = None,
        ingredient_id: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[InventoryLedger]:
        """List ledger entries with optional filters."""
        query = self.db.query(InventoryLedger)
        if warehouse_id:
            query = query.filter(InventoryLedger.warehouse_id == warehouse_id)
        if ingredient_id:
            query = query.filter(InventoryLedger.ingredient_id == ingredient_id)
        return query.order_by(InventoryLedger.created_at.desc()).offset(skip).limit(limit).all()


class HoldService:
    """Service for hold operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_hold(self, request: HoldCreateRequest) -> Hold:
        """Create a new hold and reserve inventory."""
        # Reserve inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if not inventory:
            raise ValueError("Inventory not found")

        available = inventory.quantity - inventory.reserved_quantity
        if available < request.quantity_held:
            raise ValueError("Insufficient available quantity")

        inventory.reserved_quantity += request.quantity_held

        # Create hold
        hold = Hold(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            order_id=request.order_id,
            quantity_held=request.quantity_held,
            unit=request.unit,
            status=HoldStatus.ACTIVE,
            expires_at=request.expires_at,
        )
        self.db.add(hold)
        self.db.flush()  # Flush to get hold.id

        # Create ledger entry
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="hold",
            reference_type="hold",
            reference_id=hold.id,
            quantity_change=-request.quantity_held,
            quantity_before=available,
            quantity_after=available - request.quantity_held,
            unit=request.unit,
            notes=f"Hold for order {request.order_id}",
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(hold)
        return hold

    def get_hold(self, hold_id: str) -> Hold | None:
        """Get hold by ID."""
        return self.db.query(Hold).filter(Hold.id == hold_id).first()

    def get_holds_by_order(self, order_id: str) -> list[Hold]:
        """Get all holds for an order."""
        return self.db.query(Hold).filter(Hold.order_id == order_id).all()

    def list_holds(self, skip: int = 0, limit: int = 100) -> list[Hold]:
        """List all holds with pagination."""
        return self.db.query(Hold).offset(skip).limit(limit).all()

    def confirm_hold(self, request: HoldConfirmRequest) -> Hold | None:
        """Confirm a hold (move to PAYMENT_PENDING)."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status == HoldStatus.ACTIVE:
            hold.status = HoldStatus.PAYMENT_PENDING
            hold.confirmed_at = datetime.now(UTC)
            self.db.commit()
            self.db.refresh(hold)
        return hold

    def release_hold(self, request: HoldReleaseRequest) -> Hold | None:
        """Release a hold and return reserved quantity."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status in [HoldStatus.ACTIVE, HoldStatus.PAYMENT_PENDING]:
            # Release reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held

            hold.status = HoldStatus.RELEASED
            hold.released_at = datetime.now(UTC)
            hold.notes = request.reason

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="release",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=hold.quantity_held,
                quantity_before=inventory.quantity - inventory.reserved_quantity
                if inventory
                else 0,
                quantity_after=inventory.quantity - inventory.reserved_quantity
                if inventory
                else hold.quantity_held,
                unit=hold.unit,
                notes=f"Released: {request.reason}",
            )
            self.db.add(ledger)

            self.db.commit()
            self.db.refresh(hold)
        return hold

    def consume_hold(self, request: HoldConsumeRequest) -> Hold | None:
        """Consume a hold (move to CONSUMED)."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status == HoldStatus.PAYMENT_PENDING:
            # Consume reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held
                inventory.quantity -= hold.quantity_held

            hold.status = HoldStatus.CONSUMED
            hold.consumed_at = datetime.now(UTC)

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="consume",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=-hold.quantity_held,
                quantity_before=inventory.quantity + hold.quantity_held
                if inventory
                else hold.quantity_held,
                quantity_after=inventory.quantity if inventory else 0,
                unit=hold.unit,
                notes=f"Consumed for order {hold.order_id}",
            )
            self.db.add(ledger)

            self.db.commit()
            self.db.refresh(hold)
        return hold

    def expire_holds(self) -> int:
        """Expire holds that have passed their expiry time."""
        now = datetime.now(UTC)
        expired_holds = (
            self.db.query(Hold)
            .filter(Hold.status == HoldStatus.ACTIVE, Hold.expires_at < now)
            .all()
        )
        count = 0
        for hold in expired_holds:
            # Release reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held

            hold.status = HoldStatus.EXPIRED
            hold.released_at = now

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="release",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=hold.quantity_held,
                quantity_before=inventory.quantity - inventory.reserved_quantity
                if inventory
                else 0,
                quantity_after=inventory.quantity - inventory.reserved_quantity
                if inventory
                else hold.quantity_held,
                unit=hold.unit,
                notes="Hold expired",
            )
            self.db.add(ledger)
            count += 1

        self.db.commit()
        return count
