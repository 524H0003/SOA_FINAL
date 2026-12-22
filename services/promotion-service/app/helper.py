"""Idempotent CLI helper for Promotion Service database initialization and demo seeding."""

import argparse
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from app.core import database as db_module
from app.core.database import init_database
from app.models.campaign import Campaign
from app.models.discount_type import DiscountType


def seed_demo_campaigns(*, branch_id: str | None = None) -> bool:
    """Idempotently seed canonical demo vouchers for Lau A La Carte; returns True if inserted."""
    init_database()
    db = db_module.SessionLocal()
    try:
        existing = db.query(Campaign).filter(Campaign.code == "LAU10").first()
        if existing is not None:
            return False
        now = datetime.now(UTC)
        demos = [
            Campaign(
                code="LAU10",
                name="Giam 10% Lau A La Carte",
                branch_id=branch_id,
                discount_type=DiscountType.PERCENT,
                discount_value=Decimal("10.00"),
                max_discount=Decimal("50000.00"),
                min_order_amount=Decimal("150000.00"),
                starts_at=now - timedelta(days=1),
                ends_at=now + timedelta(days=90),
                usage_limit=500,
                priority=10,
                is_public=True,
                is_active=True,
                is_deleted=False,
                version=1,
            ),
            Campaign(
                code="VIP50K",
                name="Ma Rieng Tu Giam 50K",
                branch_id=branch_id,
                discount_type=DiscountType.FIXED_AMOUNT,
                discount_value=Decimal("50000.00"),
                max_discount=None,
                min_order_amount=Decimal("250000.00"),
                starts_at=now - timedelta(days=1),
                ends_at=now + timedelta(days=90),
                usage_limit=100,
                priority=20,
                is_public=False,
                is_active=True,
                is_deleted=False,
                version=1,
            ),
        ]
        db.add_all(demos)
        db.commit()
        return True
    finally:
        db.close()


def main(argv: list[str] | None = None) -> None:
    """CLI entry point for Promotion Service maintenance tasks."""
    parser = argparse.ArgumentParser(description="Promotion Service CLI helper")
    parser.add_argument(
        "--seed-demo",
        action="store_true",
        help="Idempotently seed demo campaigns and vouchers",
    )
    parser.add_argument("--branch-id", default=None, help="Optional branch scope for demo vouchers")
    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_demo_campaigns(branch_id=args.branch_id)
        return
    parser.error("Provide --seed-demo")


if __name__ == "__main__":
    main()
