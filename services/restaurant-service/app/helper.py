"""Helper script for creating seed data from CLI."""

from app.services.restaurant_service import get_restaurant_service, get_menu_item_service
from app.core.database import get_db
from app.schemas.restaurant_schemas import RestaurantCreateRequest, MenuItemCreateRequest
from decimal import Decimal

def create_restaurant(
    name: str,
    address: str = None,
    phone: str = None,
) -> None:
    """Create a new restaurant."""
    session = next(get_db())
    restaurantService = get_restaurant_service(session)

    restaurantService.create(
        RestaurantCreateRequest(
            name=name,
            address=address,
            phone=phone,
        )
    )

    print(f"Restaurant {name} created successfully.")

def create_menu_item(
    name: str,
    sell_price: float,
    cost_price: float,
    category_id: str,
    description: str = None,
    preparation_time: int = 15,
) -> None:
    """Create a new menu item."""
    session = next(get_db())
    menuItemService = get_menu_item_service(session)

    menuItemService.create(
        MenuItemCreateRequest(
            name=name,
            description=description,
            sell_price=Decimal(str(sell_price)),
            cost_price=Decimal(str(cost_price)),
            category_id=category_id,
            preparation_time=preparation_time,
        )
    )

    print(f"Menu item {name} created successfully.")

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Create seed data for Restaurant & Menu Service")
    subparsers = parser.add_subparsers(dest="command", help="Commands")

    # Restaurant command
    restaurant_parser = subparsers.add_parser("restaurant", help="Create restaurant")
    restaurant_parser.add_argument("--name", required=True, help="Restaurant name")
    restaurant_parser.add_argument("--address", help="Address (optional)")
    restaurant_parser.add_argument("--phone", help="Phone (optional)")

    # Menu item command
    menu_parser = subparsers.add_parser("menu-item", help="Create menu item")
    menu_parser.add_argument("--name", required=True, help="Menu item name")
    menu_parser.add_argument("--sell-price", type=float, required=True, help="Sell price")
    menu_parser.add_argument("--cost-price", type=float, required=True, help="Cost price")
    menu_parser.add_argument("--category-id", required=True, help="Category ID")
    menu_parser.add_argument("--description", help="Description (optional)")
    menu_parser.add_argument("--preparation-time", type=int, default=15, help="Preparation time (optional)")

    args = parser.parse_args()

    if args.command == "restaurant":
        create_restaurant(
            name=args.name,
            address=args.address,
            phone=args.phone,
        )
    elif args.command == "menu-item":
        create_menu_item(
            name=args.name,
            sell_price=args.sell_price,
            cost_price=args.cost_price,
            category_id=args.category_id,
            description=args.description,
            preparation_time=args.preparation_time,
        )
    else:
        parser.print_help()