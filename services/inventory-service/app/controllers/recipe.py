"""Recipe controller providing CRUD operations for recipes."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.recipe.recipe_create_request import RecipeCreateRequest
from app.schemas.recipe.recipe_response import RecipeResponse
from app.schemas.recipe.recipe_update_request import RecipeUpdateRequest
from app.services.recipe.recipe_service import RecipeService


@router(prefix="/recipes", tags=["Recipes"])
class RecipeController:
    """Recipe controller for managing recipe operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the recipe controller."""
        self.recipeService = RecipeService(db)

    @post(
        "",
        response_model=RecipeResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Recipe",
    )
    def create_recipe(self, request: RecipeCreateRequest) -> RecipeResponse:
        """Create a new recipe."""
        recipe = self.recipeService.create_recipe(request)
        return RecipeResponse.model_validate(recipe)

    @get(
        "",
        response_model=list[RecipeResponse],
        summary="List All Recipes",
    )
    def list_recipes(
        self,
        menu_item_id: str | None = None,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[RecipeResponse]:
        """List all recipes."""
        if menu_item_id:
            recipes = self.recipeService.get_recipes_by_menu_item(menu_item_id)
        else:
            recipes = self.recipeService.list_recipes(skip, limit)
        return [RecipeResponse.model_validate(r) for r in recipes]

    @get(
        "/{recipe_id}",
        response_model=RecipeResponse,
        summary="Get Recipe by ID",
    )
    def get_recipe(self, recipe_id: str) -> RecipeResponse:
        """Get recipe by ID."""
        recipe = self.recipeService.get_recipe(recipe_id)
        if not recipe:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
        return RecipeResponse.model_validate(recipe)

    @put(
        "/{recipe_id}",
        response_model=RecipeResponse,
        summary="Update Recipe",
    )
    def update_recipe(self, recipe_id: str, request: RecipeUpdateRequest) -> RecipeResponse:
        """Update recipe."""
        recipe = self.recipeService.get_recipe(recipe_id)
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
        updated = self.recipeService.update_recipe(recipe_id, **updates)
        return RecipeResponse.model_validate(updated)

    @delete(
        "/{recipe_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Recipe",
    )
    def delete_recipe(self, recipe_id: str) -> None:
        """Delete recipe."""
        if not self.recipeService.delete_recipe(recipe_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
