"""IngredientService managing master ingredient catalog and initial stock (UC-018)."""

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.stock import Stock
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.warehouse import Warehouse
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.ingredient.ingredient_update_request import IngredientUpdateRequest
from app.services.warehouse.warehouse_service import WarehouseService


class IngredientService:
    """Ingredient master data with optional initial stock seeding."""

    def __init__(self, db: Session) -> None:
        """Initialize IngredientService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def create(self, data: IngredientCreateRequest, *, actor_id: str) -> Ingredient:
        """Create ingredient and optionally seed initial stock in default warehouse."""
        if data.name:
            dup = (
                self.db.query(Ingredient)
                .filter(
                    Ingredient.name == data.name,
                    Ingredient.is_deleted.is_(False),
                )
                .first()
            )
            if dup is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "INGREDIENT_NAME_EXISTS",
                        "message": "Ingredient with this name already exists",
                    },
                )
        ingredient = Ingredient(
            name=data.name,
            unit=data.unit,
            category=data.category,
            unit_cost=data.unit_cost,
            min_threshold=data.min_threshold,
            is_active=data.is_active,
            is_deleted=False,
        )
        self.db.add(ingredient)
        self.db.flush()

        warehouse = self.warehouse_service.get_default_for_branch(data.branch_id)
        stock = Stock(
            warehouse_id=warehouse.id,
            ingredient_id=ingredient.id,
            quantity_on_hand=data.initial_quantity,
            reserved_quantity=Decimal("0.0000"),
            primary_expiry_date=data.primary_expiry_date,
            version=1,
            is_deleted=False,
        )
        self.db.add(stock)
        self.db.flush()

        if data.initial_quantity > Decimal("0"):
            self.db.add(
                StockLedger(
                    stock_id=stock.id,
                    warehouse_id=warehouse.id,
                    ingredient_id=ingredient.id,
                    change_type=StockLedgerType.INITIAL,
                    quantity_change=data.initial_quantity,
                    balance_before=Decimal("0.0000"),
                    balance_after=data.initial_quantity,
                    reference_type="INGREDIENT_OPENING",
                    reference_id=ingredient.id,
                    actor_id=actor_id,
                    reason="Initial stock on ingredient creation",
                    is_deleted=False,
                )
            )
        self.db.commit()
        self.db.refresh(ingredient)
        return ingredient

    def update(self, ingredient_id: str, data: IngredientUpdateRequest) -> Ingredient:
        """Update non-price ingredient fields (UC-018 AF 1a)."""
        ingredient = self.get_by_id(ingredient_id)
        if ingredient is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "INGREDIENT_NOT_FOUND",
                    "message": "Ingredient not found",
                },
            )
        if data.name is not None and data.name != ingredient.name:
            dup = (
                self.db.query(Ingredient)
                .filter(
                    Ingredient.name == data.name,
                    Ingredient.is_deleted.is_(False),
                    Ingredient.id != ingredient.id,
                )
                .first()
            )
            if dup is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "INGREDIENT_NAME_EXISTS",
                        "message": "Ingredient with this name already exists",
                    },
                )
        if data.name is not None:
            ingredient.name = data.name
        if data.unit is not None:
            ingredient.unit = data.unit
        if data.category is not None:
            ingredient.category = data.category
        if data.is_active is not None:
            ingredient.is_active = data.is_active
        self.db.commit()
        self.db.refresh(ingredient)
        return ingredient

    def get_by_id(self, ingredient_id: str) -> Ingredient | None:
        """Return a non-deleted ingredient by UUID."""
        return (
            self.db.query(Ingredient)
            .filter(Ingredient.id == ingredient_id, Ingredient.is_deleted.is_(False))
            .first()
        )

    def list_ingredients(self, *, active_only: bool = True) -> list[Ingredient]:
        """List ingredients, optionally filtered by active status."""
        query = self.db.query(Ingredient).filter(Ingredient.is_deleted.is_(False))
        if active_only:
            query = query.filter(Ingredient.is_active.is_(True))
        return query.order_by(Ingredient.name.asc()).all()
