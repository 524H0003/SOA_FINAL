"""CLI helper for Promotion Service - seed data generation."""

import argparse
import logging
import sys
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

from mimesis import Generic, Text
from mimesis.locales import Locale
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.models.promotion import Promotion, PromotionType

# Initialize mimesis providers
generic = Generic(Locale.EN)
text = Text(Locale.EN)

logger = logging.getLogger(__name__)


def init_db() -> None:
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created successfully.")


def seed_promotions(db: Session, count: int = 20) -> list[Promotion]:
    """Seed promotions with realistic data."""
    promotions: list[Promotion] = []
    now = datetime.now(UTC)
    promo_types = list(PromotionType)
    for _ in range(count):
        promo_type = promo_types[
            generic.numeric.integer_number(start=0, end=len(promo_types) - 1)
        ]
        promotion = Promotion(
            id=str(uuid4()),
            code=text.word().upper()
            + str(generic.numeric.integer_number(start=10, end=99)),
            name=text.title() + " Promotion",
            description=text.sentence(),
            type=promo_type.value,
            value=Decimal(str(generic.numeric.decimal_number(start=5, end=50))),
            min_order_amount=(
                Decimal(
                    str(
                        generic.numeric.decimal_number(start=50000, end=200000)
                    )
                )
                if generic.random.random() > 0.5
                else None
            ),
            max_discount_amount=(
                Decimal(
                    str(
                        generic.numeric.decimal_number(start=20000, end=100000)
                    )
                )
                if generic.random.random() > 0.5
                else None
            ),
            usage_limit=(
                generic.numeric.integer_number(start=50, end=500)
                if generic.random.random() > 0.3
                else None
            ),
            used_count=generic.numeric.integer_number(start=0, end=50),
            is_active=generic.random.random() > 0.2,
            valid_from=now
            - timedelta(days=generic.numeric.integer_number(start=0, end=30)),
            valid_until=now
            + timedelta(days=generic.numeric.integer_number(start=30, end=180)),
        )
        db.add(promotion)
        promotions.append(promotion)
    db.commit()
    for p in promotions:
        db.refresh(p)
    logger.info("Seeded %d promotions.", len(promotions))
    return promotions


def seed_all(promotion_count: int = 20) -> None:
    """Seed all data."""
    db = SessionLocal()
    try:
        seed_promotions(db, promotion_count)
        logger.info("All seed data created successfully!")
    finally:
        db.close()


def main() -> None:
    """Main CLI entry point."""
    parser = argparse.ArgumentParser(description="Promotion Service CLI Helper")
    subparsers = parser.add_subparsers(dest="command", help="Available commands")

    # init-db command
    subparsers.add_parser("init-db", help="Initialize database tables")

    # seed command
    seed_parser = subparsers.add_parser("seed", help="Seed database with test data")
    seed_parser.add_argument(
        "--promotions", type=int, default=20, help="Number of promotions to seed"
    )

    args = parser.parse_args()

    if args.command == "init-db":
        init_db()
    elif args.command == "seed":
        seed_all(args.promotions)
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
