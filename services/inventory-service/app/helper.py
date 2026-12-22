"""Demo seed CLI helper for Inventory & Procurement Service."""

import argparse
from contextlib import closing
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.database import get_db, init_database
from app.models.ingredient import Ingredient
from app.models.shelf_life_item_type import ShelfLifeItemType
from app.models.supplier import Supplier
from app.models.warehouse import Warehouse
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.procurement.supplier_create_request import SupplierCreateRequest
from app.schemas.shelf_life.label_template_config_request import (
    LabelTemplateConfigRequest,
)
from app.schemas.shelf_life.shelf_life_rule_upsert_request import (
    ShelfLifeRuleUpsertRequest,
)
from app.services.ingredient.ingredient_service import IngredientService
from app.services.procurement.supplier_service import SupplierService
from app.services.shelf_life.shelf_life_config_service import ShelfLifeConfigService
from app.services.stock.stock_query_service import get_or_create_stock


def _ensure_demo_ingredient(
    db: Session,
    *,
    branch_id: str,
    warehouse_id: str,
    req: IngredientCreateRequest,
) -> Ingredient:
    """Create demo ingredient or initialize branch stock if catalog item already exists."""
    existing = (
        db.query(Ingredient)
        .filter(Ingredient.name == req.name, Ingredient.is_deleted.is_(False))
        .first()
    )
    if existing is None:
        return IngredientService(db).create(req, actor_id="seed-script")
    stock = get_or_create_stock(
        db,
        warehouse_id,
        existing.id,
        expiry_date=req.primary_expiry_date,
    )
    stock.quantity_on_hand = req.initial_quantity
    stock.primary_expiry_date = req.primary_expiry_date
    db.commit()
    return existing


def seed_demo_inventory(branch_id: str = "demo-branch-d1") -> bool:
    """Idempotently seed a default branch warehouse, core ingredients, supplier, and Date rules."""
    init_database()
    with closing(get_db()) as sessions:
        db = next(sessions)
        existing = (
            db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.is_default.is_(True),
                Warehouse.is_deleted.is_(False),
            )
            .first()
        )
        if existing is not None:
            return False

        warehouse = Warehouse(
            branch_id=branch_id,
            name=f"{branch_id} Default Warehouse",
            storage_type="COLD_AND_DRY",
            location="123 Nguyen Hue, B1 Storage",
            is_default=True,
            is_active=True,
            is_deleted=False,
        )
        db.add(warehouse)
        db.commit()
        db.refresh(warehouse)

        expiry = date.today() + timedelta(days=30)
        beef = _ensure_demo_ingredient(
            db,
            branch_id=branch_id,
            warehouse_id=warehouse.id,
            req=IngredientCreateRequest(
                branch_id=branch_id,
                name="US Prime Beef Slices",
                category="MEAT",
                unit="kg",
                unit_cost=Decimal("320000.0000"),
                min_threshold=Decimal("5.0000"),
                opened_shelf_life_hours=24,
                initial_quantity=Decimal("25.0000"),
                primary_expiry_date=expiry,
            ),
        )
        _ensure_demo_ingredient(
            db,
            branch_id=branch_id,
            warehouse_id=warehouse.id,
            req=IngredientCreateRequest(
                branch_id=branch_id,
                name="Sichuan Mala Base Paste",
                category="BROTH_BASE",
                unit="kg",
                unit_cost=Decimal("180000.0000"),
                min_threshold=Decimal("3.0000"),
                opened_shelf_life_hours=72,
                initial_quantity=Decimal("15.0000"),
                primary_expiry_date=expiry,
            ),
        )

        existing_sup = (
            db.query(Supplier)
            .filter(Supplier.contract_code == "SUP-MEAT-001", Supplier.is_deleted.is_(False))
            .first()
        )
        if existing_sup is None:
            SupplierService(db).create(
                SupplierCreateRequest(
                    name="FreshMeats Vietnam Co.",
                    phone="02838001122",
                    category="MEAT",
                    contract_code="SUP-MEAT-001",
                )
            )
        shelf_svc = ShelfLifeConfigService(db)
        shelf_svc.upsert_label_config(
            LabelTemplateConfigRequest(
                header_title="HAIDILAO KITCHEN DATE LABEL",
                storage_note="Keep chilled at 0-4C",
            )
        )
        shelf_svc.upsert_rule(
            ShelfLifeRuleUpsertRequest(
                ingredient_id=beef.id,
                item_type=ShelfLifeItemType.RAW_OPENED,
                shelf_life_hours=24,
                storage_condition="CHILLED 0-4C",
            )
        )
        return True


def main(argv: list[str] | None = None) -> None:
    """CLI entry point for seeding demo inventory data."""
    parser = argparse.ArgumentParser(description="Seed helper for Inventory Service")
    parser.add_argument("--seed-demo", action="store_true", help="Seed default branch inventory")
    parser.add_argument("--branch-id", default="demo-branch-d1", help="Target branch UUID")
    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_inventory(branch_id=args.branch_id)
        return
    parser.error("--seed-demo is required")


if __name__ == "__main__":
    main()
