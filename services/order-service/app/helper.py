"""Demo seed CLI helper for Order & Kitchen Microservice."""

import argparse
from contextlib import closing
from decimal import Decimal

from app.core.database import get_db, init_database
from app.models.kitchen_station import KitchenStation
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status import OrderStatus


def seed_demo_order(branch_id: str = "demo-branch-d1") -> bool:
    """Idempotently seed a CONFIRMED demo KDS order for kitchen workflow preview."""
    init_database()
    with closing(get_db()) as sessions:
        db = next(sessions)
        existing = (
            db.query(Order)
            .filter(
                Order.branch_id == branch_id,
                Order.session_id == "demo-session-1",
                Order.is_deleted.is_(False),
            )
            .first()
        )
        if existing is not None:
            return False

        order = Order(
            user_id="demo-customer-1",
            session_id="demo-session-1",
            branch_id=branch_id,
            table_id="demo-table-t01",
            round_number=1,
            status=OrderStatus.CONFIRMED,
            subtotal_amount=Decimal("224000.00"),
            discount_amount=Decimal("0.00"),
            tax_amount=Decimal("17920.00"),
            total_amount=Decimal("241920.00"),
            quote_version=1,
            payment_succeeded=True,
            stock_consumed=True,
            is_deleted=False,
        )
        db.add(order)
        db.flush()

        db.add(
            OrderItem(
                order_id=order.id,
                menu_item_id="demo-item-mala",
                menu_item_name="Sichuan Mala Broth",
                station=KitchenStation.HOT_POT,
                modifier_name="Large Pot",
                quantity_factor=Decimal("1.50"),
                quantity=1,
                unit_price=Decimal("189000.00"),
                item_note="Medium spicy",
                is_ready=False,
                status="PENDING",
                is_deleted=False,
            )
        )
        db.add(
            OrderItem(
                order_id=order.id,
                menu_item_id="demo-item-tea",
                menu_item_name="Iced Plum Tea",
                station=KitchenStation.BAR,
                quantity_factor=Decimal("1.00"),
                quantity=1,
                unit_price=Decimal("35000.00"),
                is_ready=False,
                status="PENDING",
                is_deleted=False,
            )
        )
        db.commit()
        return True


def main(argv: list[str] | None = None) -> None:
    """CLI entry point for seeding a demo order."""
    parser = argparse.ArgumentParser(description="Seed helper for Order Service")
    parser.add_argument("--seed-demo", action="store_true", help="Seed a demo KDS order")
    parser.add_argument("--branch-id", default="demo-branch-d1", help="Target branch UUID")
    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_order(branch_id=args.branch_id)
        return
    parser.error("--seed-demo is required")


if __name__ == "__main__":
    main()
