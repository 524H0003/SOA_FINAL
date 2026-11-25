"""CLI helper for Payment Service - seed data generation."""

import argparse
import sys
from datetime import UTC, datetime
from decimal import Decimal
from uuid import uuid4

from mimesis import Finance, Generic
from mimesis.locales import Locale
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.models.payment import Payment
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus

# Initialize mimesis providers
generic = Generic(Locale.EN)
finance = Finance(Locale.EN)


def init_db() -> None:
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)


def seed_payments(db: Session, count: int = 20) -> list[Payment]:
    """Seed payments with realistic data."""
    payments: list[Payment] = []
    for _ in range(count):
        payment = Payment(
            id=str(uuid4()),
            order_id=str(uuid4()),
            amount=Decimal(str(generic.numeric.decimal_number(start=50000, end=500000))),
            status=generic.choice(list(PaymentStatus)),
            method=generic.choice(list(PaymentMethod)),
            transaction_id=(
                finance.cryptocurrency_symbol() if generic.random.random() > 0.3 else None
            ),
            paid_at=datetime.now(UTC) if generic.random.random() > 0.5 else None,
        )
        db.add(payment)
        payments.append(payment)
    db.commit()
    for p in payments:
        db.refresh(p)
    return payments


def seed_all(payment_count: int = 20) -> None:
    """Seed all data."""
    db = SessionLocal()
    try:
        seed_payments(db, payment_count)
    finally:
        db.close()


def main() -> None:
    """Main CLI entry point."""
    parser = argparse.ArgumentParser(description="Payment Service CLI Helper")
    subparsers = parser.add_subparsers(dest="command", help="Available commands")

    # init-db command
    subparsers.add_parser("init-db", help="Initialize database tables")

    # seed command
    seed_parser = subparsers.add_parser("seed", help="Seed database with test data")
    seed_parser.add_argument("--payments", type=int, default=20, help="Number of payments to seed")

    args = parser.parse_args()

    if args.command == "init-db":
        init_db()
    elif args.command == "seed":
        seed_all(args.payments)
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
