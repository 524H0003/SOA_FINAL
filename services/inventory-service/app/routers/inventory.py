"""Inventory router using fastapi-controllers."""

from typing import List
from decimal import Decimal
from fastapi import Depends, HTTPException, status
from fastapi_controllers import Controller, get, post, put, delete
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.inventory_schemas import (
    InventoryCreateRequest,
    InventoryResponse,
    IngredientCreateRequest,
    IngredientResponse,
)
from app.services.inventory_service import InventoryService, IngredientService

class InventoryController(Controller):
    """Controller for inventory endpoints."""

    prefix = "/inventories"
    tags = ["Inventories"]

    def __init__(self, db: Session = Depends(get_db)):
        self.service = InventoryService(db)

    @post("", response_model=InventoryResponse, status_code=status.HTTP_201_CREATED)
    def create_inventory(self, request: InventoryCreateRequest) -> InventoryResponse:
        """Create a new inventory record."""
        inventory = self.service.create_inventory(request)
        return InventoryResponse.model_validate(inventory)

    @get("", response_model=List[InventoryResponse])
    def list_inventories(self, skip: int = 0, limit: int = 100) -> List[InventoryResponse]:
        """List all inventories."""
        inventories = self.service.list_inventories(skip, limit)
        return [InventoryResponse.model_validate(inv) for inv in inventories]

    @get("/{inventory_id}", response_model=InventoryResponse)
    def get_inventory(self, inventory_id: str) -> InventoryResponse:
        """Get inventory by ID."""
        inventory = self.service.get_inventory(inventory_id)
        if not inventory:
            raise HTTPException(status_code=404, detail="Inventory not found")
        return InventoryResponse.model_validate(inventory)

    @get("/ingredient/{ingredient_id}", response_model=InventoryResponse)
    def get_inventory_by_ingredient(self, ingredient_id: str) -> InventoryResponse:
        """Get inventory by ingredient ID."""
        inventory = self.service.get_inventory_by_ingredient(ingredient_id)
        if not inventory:
            raise HTTPException(status_code=404, detail="Inventory not found for this ingredient")
        return InventoryResponse.model_validate(inventory)

    @put("/{inventory_id}/quantity", response_model=InventoryResponse)
    def update_quantity(self, inventory_id: str, quantity: Decimal) -> InventoryResponse:
        """Update inventory quantity."""
        inventory = self.service.update_quantity(inventory_id, quantity)
        if not inventory:
            raise HTTPException(status_code=404, detail="Inventory not found")
        return InventoryResponse.model_validate(inventory)

    @delete("/{inventory_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_inventory(self, inventory_id: str) -> None:
        """Delete inventory record."""
        if not self.service.delete_inventory(inventory_id):
            raise HTTPException(status_code=404, detail="Inventory not found")


class IngredientController(Controller):
    """Controller for ingredient endpoints."""

    prefix = "/ingredients"
    tags = ["Ingredients"]

    def __init__(self, db: Session = Depends(get_db)):
        self.service = IngredientService(db)

    @post("", response_model=IngredientResponse, status_code=status.HTTP_201_CREATED)
    def create_ingredient(self, request: IngredientCreateRequest) -> IngredientResponse:
        """Create a new ingredient."""
        ingredient = self.service.create_ingredient(request)
        return IngredientResponse.model_validate(ingredient)

    @get("", response_model=List[IngredientResponse])
    def list_ingredients(self, skip: int = 0, limit: int = 100) -> List[IngredientResponse]:
        """List all ingredients."""
        ingredients = self.service.list_ingredients(skip, limit)
        return [IngredientResponse.model_validate(ing) for ing in ingredients]

    @get("/{ingredient_id}", response_model=IngredientResponse)
    def get_ingredient(self, ingredient_id: str) -> IngredientResponse:
        """Get ingredient by ID."""
        ingredient = self.service.get_ingredient(ingredient_id)
        if not ingredient:
            raise HTTPException(status_code=404, detail="Ingredient not found")
        return IngredientResponse.model_validate(ingredient)

    @get("/name/{name}", response_model=IngredientResponse)
    def get_ingredient_by_name(self, name: str) -> IngredientResponse:
        """Get ingredient by name."""
        ingredient = self.service.get_ingredient_by_name(name)
        if not ingredient:
            raise HTTPException(status_code=404, detail="Ingredient not found")
        return IngredientResponse.model_validate(ingredient)

    @put("/{ingredient_id}", response_model=IngredientResponse)
    def update_ingredient(self, ingredient_id: str, **kwargs) -> IngredientResponse:
        """Update ingredient fields."""
        ingredient = self.service.update_ingredient(ingredient_id, **kwargs)
        if not ingredient:
            raise HTTPException(status_code=404, detail="Ingredient not found")
        return IngredientResponse.model_validate(ingredient)

    @delete("/{ingredient_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_ingredient(self, ingredient_id: str) -> None:
        """Delete ingredient."""
        if not self.service.delete_ingredient(ingredient_id):
            raise HTTPException(status_code=404, detail="Ingredient not found")