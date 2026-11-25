"""InventoryService definition."""

from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.inventory import Inventory
from app.schemas.inventory.inventory_schemas import (
    InventoryCreateRequest,
)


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

    def update_quantity(self, inventory_id: str, quantity: Decimal) -> Inventory | None:
        """Update inventory quantity."""
        inventory = self.get_inventory(inventory_id)
        if inventory:
            inventory.quantity = quantity
            self.db.commit()
            self.db.refresh(inventory)
        return inventory

    def update_inventory(self, inventory_id: str, **kwargs: object) -> Inventory | None:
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
        inventory = self.get_inventory_by_warehouse_ingredient(warehouse_id, ingredient_id)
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
        inventory = self.get_inventory_by_warehouse_ingredient(warehouse_id, ingredient_id)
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
        inventory = self.get_inventory_by_warehouse_ingredient(warehouse_id, ingredient_id)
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
