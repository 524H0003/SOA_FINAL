"""AvailabilityService computing daily_stock_availability across active BOMs and Stock."""

from datetime import UTC, date, datetime
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.daily_stock_availability import DailyStockAvailability
from app.models.event_outbox import EventOutbox
from app.models.ingredient import Ingredient
from app.models.recipe import Recipe
from app.models.recipe_item import RecipeItem
from app.models.stock import Stock
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.services.recipe.recipe_service import convert_quantity


class AvailabilityService:
    """Keeps per-shift dish availability cache synchronized with Stock and Recipes."""

    def __init__(self, db: Session) -> None:
        """Initialize AvailabilityService with DB session."""
        self.db = db

    def list_availability(
        self,
        branch_id: str,
        *,
        shift_date: date | None = None,
    ) -> list[DailyStockAvailability]:
        """List daily_stock_availability entries for a branch and shift date."""
        target_date = shift_date or datetime.now(UTC).date()
        return (
            self.db.query(DailyStockAvailability)
            .filter(
                DailyStockAvailability.branch_id == branch_id,
                DailyStockAvailability.shift_date == target_date,
            )
            .order_by(DailyStockAvailability.menu_item_id.asc())
            .all()
        )

    def _warehouse_available_by_type(
        self, branch_id: str, wtype: WarehouseType
    ) -> dict[str, Decimal]:
        """Aggregate available ingredient quantities for a branch across warehouses of type."""
        warehouses = (
            self.db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == wtype,
                Warehouse.is_deleted.is_(False),
                Warehouse.is_active.is_(True),
            )
            .all()
        )
        target_wh_ids = [w.id for w in warehouses]
        if not target_wh_ids:
            return {}
        stocks = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id.in_(target_wh_ids),
                Stock.is_deleted.is_(False),
            )
            .all()
        )
        avail: dict[str, Decimal] = {}
        for stock in stocks:
            free = max(Decimal("0"), stock.quantity_on_hand - stock.reserved_quantity)
            avail[stock.ingredient_id] = (
                avail.get(stock.ingredient_id, Decimal("0")) + free
            )
        return avail

    def _compute_for_recipes(  # noqa: C901
        self,
        branch_id: str,
        recipes: list[Recipe],
        *,
        target_date: date,
        emit_depleted_events: bool,
    ) -> tuple[list[DailyStockAvailability], list[DailyStockAvailability]]:
        """Recompute DailyStockAvailability rows with two-tier ZONE vs MAIN logic."""
        if not recipes:
            return [], []
        zone_avail_by_ing = self._warehouse_available_by_type(
            branch_id, WarehouseType.ZONE
        )
        main_avail_by_ing = self._warehouse_available_by_type(
            branch_id, WarehouseType.MAIN
        )
        recipe_ids = [r.id for r in recipes]
        items = (
            self.db.query(RecipeItem)
            .filter(
                RecipeItem.recipe_id.in_(recipe_ids), RecipeItem.is_deleted.is_(False)
            )
            .all()
        )
        items_by_recipe: dict[str, list[RecipeItem]] = {}
        ing_ids: set[str] = set()
        for item in items:
            items_by_recipe.setdefault(item.recipe_id, []).append(item)
            ing_ids.add(item.ingredient_id)
        ings_by_id = (
            {
                row.id: row
                for row in self.db.query(Ingredient)
                .filter(Ingredient.id.in_(ing_ids), Ingredient.is_deleted.is_(False))
                .all()
            }
            if ing_ids
            else {}
        )
        existing_rows = {
            row.menu_item_id: row
            for row in self.db.query(DailyStockAvailability)
            .filter(
                DailyStockAvailability.branch_id == branch_id,
                DailyStockAvailability.shift_date == target_date,
                DailyStockAvailability.menu_item_id.in_(
                    [r.menu_item_id for r in recipes]
                ),
            )
            .all()
        }

        updated_rows: list[DailyStockAvailability] = []
        depleted_rows: list[DailyStockAvailability] = []
        for recipe in recipes:
            bom_items = items_by_recipe.get(recipe.id, [])
            if not bom_items:
                continue
            min_zone_servings: int | None = None
            min_main_servings: int | None = None
            limiting_ing_id: str | None = None
            low_stock = False
            for bom in bom_items:
                ing = ings_by_id.get(bom.ingredient_id)
                if ing is None or bom.quantity_per_unit <= Decimal("0"):
                    zone_servings = 0
                    main_servings = 0
                else:
                    raw_zone = zone_avail_by_ing.get(ing.id, Decimal("0"))
                    raw_main = main_avail_by_ing.get(ing.id, Decimal("0"))
                    if (
                        ing.min_threshold > Decimal("0")
                        and raw_zone <= ing.min_threshold
                    ):
                        low_stock = True
                    try:
                        zone_conv = convert_quantity(raw_zone, ing.unit, bom.unit)
                        zone_servings = int(zone_conv // bom.quantity_per_unit)
                    except HTTPException:
                        zone_servings = 0
                    try:
                        main_conv = convert_quantity(raw_main, ing.unit, bom.unit)
                        main_servings = int(main_conv // bom.quantity_per_unit)
                    except HTTPException:
                        main_servings = 0
                if min_zone_servings is None or zone_servings < min_zone_servings:
                    min_zone_servings = zone_servings
                    limiting_ing_id = bom.ingredient_id
                if min_main_servings is None or main_servings < min_main_servings:
                    min_main_servings = main_servings
            final_servings = min_zone_servings if min_zone_servings is not None else 0
            final_main_servings = (
                min_main_servings if min_main_servings is not None else 0
            )
            if final_servings == 0:
                low_stock = True
            needs_replenishment = (
                low_stock or final_servings == 0
            ) and final_main_servings > 0
            is_avail = final_servings > 0 or final_main_servings > 0

            row = existing_rows.get(recipe.menu_item_id)
            prev_avail = row.is_available if row is not None else True
            if row is None:
                row = DailyStockAvailability(
                    branch_id=branch_id,
                    shift_date=target_date,
                    menu_item_id=recipe.menu_item_id,
                    max_servings=final_servings,
                    main_max_servings=final_main_servings,
                    is_low_stock=low_stock,
                    needs_replenishment=needs_replenishment,
                    is_available=is_avail,
                    limiting_ingredient_id=limiting_ing_id,
                )
                self.db.add(row)
            else:
                row.max_servings = final_servings
                row.main_max_servings = final_main_servings
                row.is_low_stock = low_stock
                row.needs_replenishment = needs_replenishment
                row.is_available = is_avail
                row.limiting_ingredient_id = limiting_ing_id
            updated_rows.append(row)
            if not is_avail and (prev_avail or emit_depleted_events):
                depleted_rows.append(row)
                if emit_depleted_events:
                    self.db.add(
                        EventOutbox(
                            aggregate_type="MenuItem",
                            aggregate_id=recipe.menu_item_id,
                            event_type="DishStockDepleted",
                            producer="inventory-service",
                            payload={
                                "branch_id": branch_id,
                                "menu_item_id": recipe.menu_item_id,
                                "is_available": False,
                                "max_servings": final_servings,
                                "main_max_servings": final_main_servings,
                                "limiting_ingredient_id": limiting_ing_id,
                            },
                        )
                    )
        return updated_rows, depleted_rows

    def refresh_branch(
        self,
        branch_id: str,
        *,
        shift_date: date | None = None,
    ) -> tuple[list[DailyStockAvailability], list[DailyStockAvailability]]:
        """Refresh daily_stock_availability for every active recipe in a branch."""
        target_date = shift_date or datetime.now(UTC).date()
        recipes = (
            self.db.query(Recipe)
            .filter(Recipe.is_active.is_(True), Recipe.is_deleted.is_(False))
            .all()
        )
        updated, depleted = self._compute_for_recipes(
            branch_id,
            recipes,
            target_date=target_date,
            emit_depleted_events=True,
        )
        self.db.commit()
        for row in updated:
            self.db.refresh(row)
        return updated, depleted

    def recalculate_for_ingredients(
        self,
        branch_id: str,
        ingredient_ids: set[str],
        *,
        shift_date: date | None = None,
    ) -> list[DailyStockAvailability]:
        """Stage availability updates + DishStockDepleted events inside active transaction."""
        if not ingredient_ids:
            return []
        target_date = shift_date or datetime.now(UTC).date()
        matching_recipe_ids = {
            row[0]
            for row in self.db.query(RecipeItem.recipe_id)
            .filter(
                RecipeItem.ingredient_id.in_(ingredient_ids),
                RecipeItem.is_deleted.is_(False),
            )
            .all()
        }
        if not matching_recipe_ids:
            return []
        recipes = (
            self.db.query(Recipe)
            .filter(
                Recipe.id.in_(matching_recipe_ids),
                Recipe.is_active.is_(True),
                Recipe.is_deleted.is_(False),
            )
            .all()
        )
        _, depleted = self._compute_for_recipes(
            branch_id,
            recipes,
            target_date=target_date,
            emit_depleted_events=True,
        )
        return depleted
