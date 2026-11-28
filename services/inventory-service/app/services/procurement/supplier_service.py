"""SupplierService implementing UC-043 contracted supplier management."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.supplier import Supplier
from app.schemas.procurement.supplier_create_request import SupplierCreateRequest
from app.schemas.procurement.supplier_update_request import SupplierUpdateRequest


class SupplierService:
    """Manages contracted suppliers enforcing unique contract_code and soft deletion."""

    def __init__(self, db: Session) -> None:
        """Initialize SupplierService with DB session."""
        self.db = db

    def get_by_id(self, supplier_id: str) -> Supplier | None:
        """Return a non-deleted supplier by UUID."""
        return (
            self.db.query(Supplier)
            .filter(Supplier.id == supplier_id, Supplier.is_deleted.is_(False))
            .first()
        )

    def list_suppliers(self, *, active_only: bool = False) -> list[Supplier]:
        """List non-deleted suppliers."""
        query = self.db.query(Supplier).filter(Supplier.is_deleted.is_(False))
        if active_only:
            query = query.filter(Supplier.is_active.is_(True))
        return query.order_by(Supplier.name.asc()).all()

    def create(self, data: SupplierCreateRequest) -> Supplier:
        """Create a contracted supplier with unique contract_code."""
        existing = (
            self.db.query(Supplier)
            .filter(
                Supplier.contract_code == data.contract_code,
                Supplier.is_deleted.is_(False),
            )
            .first()
        )
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "CONTRACT_CODE_EXISTS",
                    "message": f"Contract code '{data.contract_code}' already exists",
                },
            )
        supplier = Supplier(
            name=data.name,
            phone=data.phone,
            category=data.category,
            contract_code=data.contract_code,
            is_active=data.is_active,
            is_deleted=False,
        )
        self.db.add(supplier)
        self.db.commit()
        self.db.refresh(supplier)
        return supplier

    def update(self, supplier_id: str, data: SupplierUpdateRequest) -> Supplier:
        """Partially update supplier profile or active status."""
        supplier = self.get_by_id(supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SUPPLIER_NOT_FOUND", "message": "Supplier not found"},
            )
        if data.name is not None:
            supplier.name = data.name
        if data.phone is not None:
            supplier.phone = data.phone
        if data.category is not None:
            supplier.category = data.category
        if data.is_active is not None:
            supplier.is_active = data.is_active
        self.db.commit()
        self.db.refresh(supplier)
        return supplier

    def soft_delete(self, supplier_id: str) -> None:
        """Soft-delete a supplier preserving historical PO references (BR-017)."""
        supplier = self.get_by_id(supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SUPPLIER_NOT_FOUND", "message": "Supplier not found"},
            )
        supplier.is_deleted = True
        supplier.is_active = False
        self.db.commit()
