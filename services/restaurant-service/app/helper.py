"""Seed CLI helper for Restaurant & Menu Service development and demo data."""

import argparse
from contextlib import closing
from decimal import Decimal

from app.core.database import get_db, init_database
from app.models.kitchen_station import KitchenStation
from app.models.menu_item_badge import MenuItemBadge
from app.models.restaurant import Restaurant
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_modifier_input import MenuItemModifierInput
from app.schemas.restaurant.restaurant_create_request import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_response import RestaurantResponse
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.tax_config.tax_config_create_request import TaxConfigCreateRequest
from app.services.branch.branch_service import BranchService
from app.services.category.category_service import CategoryService
from app.services.menu_item.menu_item_service import MenuItemService
from app.services.restaurant.restaurant_service import RestaurantService
from app.services.table.table_service import TableService
from app.services.tax_config.tax_config_service import TaxConfigService


def create_restaurant(
    name: str,
    description: str | None = None,
    image_key: str | None = None,
) -> RestaurantResponse:
    """Create a restaurant and close the database session cleanly."""
    with closing(get_db()) as sessions:
        db = next(sessions)
        record = RestaurantService(db).create(
            RestaurantCreateRequest(
                name=name,
                description=description,
                image_key=image_key,
            )
        )
        return RestaurantResponse.model_validate(record)


def seed_demo_restaurant() -> bool:
    """Idempotently seed a demo Hotpot restaurant, branch, tables, tax config, and menu."""
    init_database()
    with closing(get_db()) as sessions:
        db = next(sessions)
        existing = (
            db.query(Restaurant)
            .filter(Restaurant.name == "Haidilao Demo Hotpot", Restaurant.is_deleted.is_(False))
            .first()
        )
        if existing is not None:
            return False

        rest = RestaurantService(db).create(
            RestaurantCreateRequest(
                name="Haidilao Demo Hotpot",
                description="Authentic multi-branch hotpot dining experience",
                image_key="restaurants/2026/01/demo-restaurant.jpg",
            )
        )
        branch = BranchService(db).create(
            BranchCreateRequest(
                restaurant_id=rest.id,
                name="District 1 Flagship",
                address="123 Nguyen Hue, District 1, HCMC",
                phone="02838220001",
                is_serving=True,
            )
        )
        TaxConfigService(db).create(
            TaxConfigCreateRequest(branch_id=branch.id, tax_rate=Decimal("0.0800"))
        )
        table_service = TableService(db)
        for num, area in (("T01", "Main Hall"), ("T02", "Main Hall"), ("V01", "VIP Room")):
            table_service.create(
                TableCreateRequest(
                    branch_id=branch.id,
                    table_number=num,
                    area_name=area,
                    capacity=6 if area == "VIP Room" else 4,
                )
            )
        broth_cat = CategoryService(db).create(
            CategoryCreateRequest(restaurant_id=rest.id, name="Hotpot Broths", display_order=1)
        )
        MenuItemService(db).create(
            MenuItemCreateRequest(
                category_id=broth_cat.id,
                name="Sichuan Mala Broth",
                description="Signature numbing spicy broth",
                station=KitchenStation.HOT_POT,
                price=Decimal("189000.00"),
                prep_time_minutes=10,
                image_key="menu_items/2026/01/demo-mala-broth.jpg",
                badge=MenuItemBadge.BEST_SELLER,
                recipe_steps=["Boil base stock", "Add mala chili oil", "Garnish with scallions"],
                modifiers=[
                    MenuItemModifierInput(
                        name="Large Pot",
                        quantity_factor=Decimal("1.50"),
                        price_delta=Decimal("40000.00"),
                    )
                ],
            )
        )
        return True


def main(argv: list[str] | None = None) -> None:
    """CLI entry point to seed demo restaurant data or create one restaurant."""
    parser = argparse.ArgumentParser(description="Seed helper for Restaurant & Menu Service")
    parser.add_argument("--seed-demo", action="store_true", help="Seed complete demo restaurant")
    parser.add_argument("--name", help="Restaurant name")
    parser.add_argument("--description", help="Restaurant description")

    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_restaurant()
        return
    if not args.name:
        parser.error("--name is required unless --seed-demo is passed")
    create_restaurant(name=args.name, description=args.description)


if __name__ == "__main__":
    main()
