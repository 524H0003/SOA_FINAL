"""RecipeService implementing UC-020 versioned BOM creation and lookup."""

from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.models.ingredient import Ingredient
from app.models.recipe import Recipe
from app.models.recipe_item import RecipeItem
from app.schemas.recipe.recipe_create_request import RecipeCreateRequest
from app.schemas.recipe.recipe_item_response import RecipeItemResponse
from app.schemas.recipe.recipe_response import RecipeResponse

_UNIT_TO_BASE: dict[str, tuple[str, Decimal]] = {
    "g": ("mass", Decimal("1")),
    "kg": ("mass", Decimal("1000")),
    "ml": ("volume", Decimal("1")),
    "l": ("volume", Decimal("1000")),
    "pcs": ("count", Decimal("1")),
    "unit": ("count", Decimal("1")),
    "pack": ("pack", Decimal("1")),
}


def convert_quantity(quantity: Decimal, from_unit: str, to_unit: str) -> Decimal:
    """Convert quantity between compatible measurement units or raise 400."""
    src = from_unit.strip().lower()
    dst = to_unit.strip().lower()
    if src == dst:
        return quantity
    src_info = _UNIT_TO_BASE.get(src)
    dst_info = _UNIT_TO_BASE.get(dst)
    if src_info is None or dst_info is None or src_info[0] != dst_info[0]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INCOMPATIBLE_UNIT",
                "message": f"Cannot convert unit '{from_unit}' to '{to_unit}'",
            },
        )
    return (quantity * src_info[1]) / dst_info[1]


class RecipeService:
    """Manages versioned dish Bills of Materials without mutating active hold snapshots."""

    def __init__(
        self,
        db: Session,
        restaurant_client: RestaurantClient | None = None,
    ) -> None:
        """Initialize RecipeService with DB session and RestaurantClient."""
        self.db = db
        self.restaurant_client = restaurant_client or RestaurantClient()

    def _serialize(self, recipe: Recipe) -> RecipeResponse:
        """Serialize a Recipe header alongside its non-deleted RecipeItem lines."""
        items = (
            self.db.query(RecipeItem)
            .filter(RecipeItem.recipe_id == recipe.id, RecipeItem.is_deleted.is_(False))
            .all()
        )
        return RecipeResponse(
            id=recipe.id,
            menu_item_id=recipe.menu_item_id,
            version=recipe.version,
            effective_from=recipe.effective_from,
            effective_to=recipe.effective_to,
            is_active=recipe.is_active,
            items=[RecipeItemResponse.model_validate(i) for i in items],
        )

    def get_by_id(self, recipe_id: str) -> RecipeResponse | None:
        """Return a non-deleted BOM version by UUID."""
        recipe = (
            self.db.query(Recipe)
            .filter(Recipe.id == recipe_id, Recipe.is_deleted.is_(False))
            .first()
        )
        return self._serialize(recipe) if recipe is not None else None

    def list_recipes(
        self,
        *,
        menu_item_id: str | None = None,
        active_only: bool = True,
    ) -> list[RecipeResponse]:
        """List non-deleted BOMs optionally filtered by menu_item_id and active flag."""
        query = self.db.query(Recipe).filter(Recipe.is_deleted.is_(False))
        if menu_item_id:
            query = query.filter(Recipe.menu_item_id == menu_item_id)
        if active_only:
            query = query.filter(Recipe.is_active.is_(True))
        recipes = query.order_by(Recipe.menu_item_id.asc(), Recipe.version.desc()).all()
        return [self._serialize(r) for r in recipes]

    def _validate_lines(self, data: RecipeCreateRequest) -> None:
        """Validate uniqueness, ingredient existence, and unit compatibility for BOM lines."""
        seen: set[str] = set()
        for line in data.items:
            if line.ingredient_id in seen:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "DUPLICATE_BOM_INGREDIENT",
                        "message": f"Duplicate ingredient '{line.ingredient_id}' in BOM",
                    },
                )
            seen.add(line.ingredient_id)
            ingredient = (
                self.db.query(Ingredient)
                .filter(
                    Ingredient.id == line.ingredient_id,
                    Ingredient.is_deleted.is_(False),
                )
                .first()
            )
            if ingredient is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "INGREDIENT_NOT_FOUND",
                        "message": f"Ingredient '{line.ingredient_id}' not found",
                    },
                )
            convert_quantity(line.quantity_per_unit, line.unit, ingredient.unit)

    async def create(
        self,
        data: RecipeCreateRequest,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> RecipeResponse:
        """Verify dish via Restaurant Service and create a new active BOM version (UC-020)."""
        await self.restaurant_client.get_menu_item(
            data.menu_item_id,
            cookies=cookies,
            request_id=request_id,
        )
        self._validate_lines(data)

        now = datetime.now(UTC)
        prior_recipes = (
            self.db.query(Recipe)
            .filter(Recipe.menu_item_id == data.menu_item_id, Recipe.is_deleted.is_(False))
            .order_by(Recipe.version.desc())
            .all()
        )
        next_version = (prior_recipes[0].version + 1) if prior_recipes else 1
        for prior in prior_recipes:
            if prior.is_active:
                prior.is_active = False
                prior.effective_to = now

        recipe = Recipe(
            menu_item_id=data.menu_item_id,
            version=next_version,
            effective_from=now,
            is_active=True,
            is_deleted=False,
        )
        self.db.add(recipe)
        self.db.flush()

        for line in data.items:
            self.db.add(
                RecipeItem(
                    recipe_id=recipe.id,
                    ingredient_id=line.ingredient_id,
                    quantity_per_unit=line.quantity_per_unit,
                    unit=line.unit,
                    is_deleted=False,
                )
            )
        self.db.commit()
        self.db.refresh(recipe)
        return self._serialize(recipe)

    def soft_delete(self, recipe_id: str) -> None:
        """Soft-delete a BOM version without altering existing hold snapshots."""
        recipe = (
            self.db.query(Recipe)
            .filter(Recipe.id == recipe_id, Recipe.is_deleted.is_(False))
            .first()
        )
        if recipe is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RECIPE_NOT_FOUND", "message": "Recipe not found"},
            )
        recipe.is_deleted = True
        recipe.is_active = False
        recipe.effective_to = datetime.now(UTC)
        self.db.commit()
