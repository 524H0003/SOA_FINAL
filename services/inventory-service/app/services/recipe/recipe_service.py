"""RecipeService definition."""

from sqlalchemy.orm import Session

from app.models.recipe import Recipe
from app.schemas.recipe.recipe_create_request import RecipeCreateRequest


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
