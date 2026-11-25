"""Warehouse Service module."""

from sqlalchemy.orm import Session

from app.models.warehouse import Warehouse
from app.schemas.warehouse.warehouse_create_request import WarehouseCreateRequest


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

    def update_warehouse(self, warehouse_id: str, **kwargs: object) -> Warehouse | None:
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
