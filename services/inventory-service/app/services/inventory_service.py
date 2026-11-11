"""Inventory service layer."""

from typing import List, Optional
from decimal import Decimal
from sqlalchemy.orm import Session
from app.models.inventory import Inventory
from app.models.ingredient import Ingredient
from app.schemas.inventory_schemas import (
    InventoryCreateRequest,
    IngredientCreateRequest,
)

class InventoryService:
    """Service for inventory operations."""

    def __init__(self, db: Session):
        self.db = db

    def create_inventory(self, request: InventoryCreateRequest) -> Inventory:
        """Create a new inventory record."""
        inventory = Inventory(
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

    def get_inventory(self, inventory_id: str) -> Optional[Inventory]:
        """Get inventory by ID."""
        return self.db.query(Inventory).filter(Inventory.id == inventory_id).first()

    def get_inventory_by_ingredient(self, ingredient_id: str) -> Optional[Inventory]:
        """Get inventory by ingredient ID."""
        return self.db.query(Inventory).filter(Inventory.ingredient_id == ingredient_id).first()

    def list_inventories(self, skip: int = 0, limit: int = 100) -> List[Inventory]:
        """List all inventories with pagination."""
        return self.db.query(Inventory).offset(skip).limit(limit).all()

    def update_quantity(self, inventory_id: str, quantity: Decimal) -> Optional[Inventory]:
        """Update inventory quantity."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            inventory.quantity = quantity
            self.db.commit()
            self.db.refresh(inventory)
        return inventory

    def delete_inventory(self, inventory_id: str) -> bool:
        """Delete inventory record."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            self.db.delete(inventory)
            self.db.commit()
            return True
        return False


class IngredientService:
    """Service for ingredient operations."""

    def __init__(self, db: Session):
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

    def get_ingredient(self, ingredient_id: str) -> Optional[Ingredient]:
        """Get ingredient by ID."""
        return self.db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()

    def get_ingredient_by_name(self, name: str) -> Optional[Ingredient]:
        """Get ingredient by name."""
        return self.db.query(Ingredient).filter(Ingredient.name == name).first()

    def list_ingredients(self, skip: int = 0, limit: int = 100) -> List[Ingredient]:
        """List all ingredients with pagination."""
        return self.db.query(Ingredient).offset(skip).limit(limit).all()

    def update_ingredient(self, ingredient_id: str, **kwargs) -> Optional[Ingredient]:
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