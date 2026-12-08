"""SupplierService implementing UC-042 contracted supplier management."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.supplier import Supplier
from app.models.supplier_ingredient_sku import SupplierIngredientSku
from app.schemas.procurement.supplier_create_request import SupplierCreateRequest
from app.schemas.procurement.supplier_sku_upsert_request import SupplierSkuUpsertRequest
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
            is_primary=data.is_primary,
            backup_supplier_ids=list(data.backup_supplier_ids),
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
        if data.is_primary is not None:
            supplier.is_primary = data.is_primary
        if data.backup_supplier_ids is not None:
            supplier.backup_supplier_ids = list(data.backup_supplier_ids)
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

    def list_all_skus(self) -> list[SupplierIngredientSku]:
        """List all active SKU-to-ingredient mappings across all suppliers."""
        return (
            self.db.query(SupplierIngredientSku)
            .filter(SupplierIngredientSku.is_deleted.is_(False))
            .order_by(
                SupplierIngredientSku.ingredient_id.asc(),
                SupplierIngredientSku.supplier_sku.asc(),
            )
            .all()
        )

    def list_skus(self, supplier_id: str) -> list[SupplierIngredientSku]:
        """List active SKU-to-ingredient mappings for a supplier."""
        supplier = self.get_by_id(supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SUPPLIER_NOT_FOUND", "message": "Supplier not found"},
            )
        return (
            self.db.query(SupplierIngredientSku)
            .filter(
                SupplierIngredientSku.supplier_id == supplier_id,
                SupplierIngredientSku.is_deleted.is_(False),
            )
            .order_by(SupplierIngredientSku.supplier_sku.asc())
            .all()
        )

    def upsert_sku(
        self,
        supplier_id: str,
        data: SupplierSkuUpsertRequest,
    ) -> SupplierIngredientSku:
        """Bind or update a supplier SKU mapping to an internal ingredient_id."""
        supplier = self.get_by_id(supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SUPPLIER_NOT_FOUND", "message": "Supplier not found"},
            )
        ingredient = (
            self.db.query(Ingredient)
            .filter(Ingredient.id == data.ingredient_id, Ingredient.is_deleted.is_(False))
            .first()
        )
        if ingredient is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "INGREDIENT_NOT_FOUND", "message": "Ingredient not found"},
            )
        sku = data.supplier_sku.strip()
        existing = (
            self.db.query(SupplierIngredientSku)
            .filter(
                SupplierIngredientSku.supplier_id == supplier_id,
                SupplierIngredientSku.supplier_sku == sku,
            )
            .first()
        )
        if existing is not None:
            existing.ingredient_id = ingredient.id
            existing.supplier_item_name = data.supplier_item_name
            existing.is_deleted = False
            self.db.commit()
            self.db.refresh(existing)
            return existing
        mapping = SupplierIngredientSku(
            supplier_id=supplier_id,
            ingredient_id=ingredient.id,
            supplier_sku=sku,
            supplier_item_name=data.supplier_item_name,
            is_deleted=False,
        )
        self.db.add(mapping)
        self.db.commit()
        self.db.refresh(mapping)
        return mapping
