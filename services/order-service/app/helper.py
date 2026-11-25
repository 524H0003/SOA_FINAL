"""Helper script for creating seed data from CLI."""

import argparse
import logging
from decimal import Decimal

from app.core.database import get_db
from app.schemas.order.order_schemas import OrderCreateRequest
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.services.order.order_service import get_order_item_service, get_order_service

logger = logging.getLogger(__name__)


def create_order(
    user_id: str,
    restaurant_id: str,
    total_amount: float,
    delivery_address: str | None = None,
    notes: str | None = None,
) -> None:
    """Create a new order."""
    session = next(get_db())
    orderService = get_order_service(session)

    orderService.create(
        OrderCreateRequest(
            user_id=user_id,
            restaurant_id=restaurant_id,
            total_amount=Decimal(str(total_amount)),
            delivery_address=delivery_address,
            notes=notes,
        )
    )

    logger.info("Order for user %s created successfully.", user_id)


def create_order_item(
    order_id: str,
    menu_item_id: str,
    quantity: int,
    unit_price: float,
) -> None:
    """Create a new order item."""
    session = next(get_db())
    orderItemService = get_order_item_service(session)

    orderItemService.create(
        OrderItemCreateRequest(
            menu_item_id=menu_item_id,
            quantity=quantity,
            unit_price=Decimal(str(unit_price)),
        ),
        order_id=order_id,
    )

    logger.info("Order item for order %s created successfully.", order_id)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create seed data for Order Service")
    subparsers = parser.add_subparsers(dest="command", help="Commands")

    # Order command
    order_parser = subparsers.add_parser("order", help="Create order")
    order_parser.add_argument("--user-id", required=True, help="User ID")
    order_parser.add_argument("--restaurant-id", required=True, help="Restaurant ID")
    order_parser.add_argument("--total-amount", type=float, required=True, help="Total amount")
    order_parser.add_argument("--delivery-address", help="Delivery address (optional)")
    order_parser.add_argument("--notes", help="Notes (optional)")

    # Order item command
    item_parser = subparsers.add_parser("order-item", help="Create order item")
    item_parser.add_argument("--order-id", required=True, help="Order ID")
    item_parser.add_argument("--menu-item-id", required=True, help="Menu item ID")
    item_parser.add_argument("--quantity", type=int, required=True, help="Quantity")
    item_parser.add_argument("--unit-price", type=float, required=True, help="Unit price")

    logging.basicConfig(level=logging.INFO)
    args = parser.parse_args()

    if args.command == "order":
        create_order(
            user_id=args.user_id,
            restaurant_id=args.restaurant_id,
            total_amount=args.total_amount,
            delivery_address=args.delivery_address,
            notes=args.notes,
        )
    elif args.command == "order-item":
        create_order_item(
            order_id=args.order_id,
            menu_item_id=args.menu_item_id,
            quantity=args.quantity,
            unit_price=args.unit_price,
        )
    else:
        parser.print_help()
