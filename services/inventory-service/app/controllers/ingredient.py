"""Ingredient controller providing CRUD operations for ingredients."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.ingredient.ingredient_response import IngredientResponse
from app.schemas.ingredient.ingredient_update_request import IngredientUpdateRequest
from app.services.ingredient.ingredient_service import IngredientService


@router(prefix="/ingredients", tags=["Ingredients"])
class IngredientController:
    """Ingredient controller for managing ingredient operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the ingredient controller."""
        self.ingredientService = IngredientService(db)

    @post(
        "",
        response_model=IngredientResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Ingredient",
    )
    def create_ingredient(self, request: IngredientCreateRequest) -> IngredientResponse:
        """Create a new ingredient."""
        existing = self.ingredientService.get_ingredient_by_name(request.name)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Ingredient with name {request.name} already exists",
            )
        ingredient = self.ingredientService.create_ingredient(request)
        return IngredientResponse.model_validate(ingredient)

    @get(
        "",
        response_model=list[IngredientResponse],
        summary="List All Ingredients",
    )
    def list_ingredients(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[IngredientResponse]:
        """List all ingredients."""
        ingredients = self.ingredientService.list_ingredients(skip, limit)
        return [IngredientResponse.model_validate(i) for i in ingredients]

    @get(
        "/{ingredient_id}",
        response_model=IngredientResponse,
        summary="Get Ingredient by ID",
    )
    def get_ingredient(self, ingredient_id: str) -> IngredientResponse:
        """Get ingredient by ID."""
        ingredient = self.ingredientService.get_ingredient(ingredient_id)
        if not ingredient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found"
            )
        return IngredientResponse.model_validate(ingredient)

    @put(
        "/{ingredient_id}",
        response_model=IngredientResponse,
        summary="Update Ingredient",
    )
    def update_ingredient(
        self, ingredient_id: str, request: IngredientUpdateRequest
    ) -> IngredientResponse:
        """Update ingredient."""
        ingredient = self.ingredientService.get_ingredient(ingredient_id)
        if not ingredient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found"
            )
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
        updated = self.ingredientService.update_ingredient(ingredient_id, **updates)
        return IngredientResponse.model_validate(updated)

    @delete(
        "/{ingredient_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Ingredient",
    )
    def delete_ingredient(self, ingredient_id: str) -> None:
        """Delete ingredient."""
        if not self.ingredientService.delete_ingredient(ingredient_id):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found"
            )
