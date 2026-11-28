"""Idempotent CLI helper for Payment Service database initialization and gateway seeding."""

import argparse

from app.core import database as db_module
from app.core.database import init_database
from app.models.payment_gateway_config import PaymentGatewayConfig
from app.models.payment_method import PaymentMethod


def seed_default_gateways() -> bool:
    """Idempotently seed default sepay.vn and counter cash gateway configs."""
    init_database()
    db = db_module.SessionLocal()
    try:
        existing = (
            db.query(PaymentGatewayConfig).filter(PaymentGatewayConfig.provider == "sepay").first()
        )
        if existing is not None:
            return False
        db.add_all(
            [
                PaymentGatewayConfig(
                    provider="sepay",
                    payment_method=PaymentMethod.ONLINE_SEPAY,
                    auth_scheme="APIKEY",
                    supported_currency="VND",
                    webhook_secret_ref="SEPAY_WEBHOOK_API_KEY",  # noqa: S106 - env var name
                    priority=1,
                    active=True,
                    is_deleted=False,
                ),
                PaymentGatewayConfig(
                    provider="sepay",
                    payment_method=PaymentMethod.BANK_TRANSFER,
                    auth_scheme="APIKEY",
                    supported_currency="VND",
                    webhook_secret_ref="SEPAY_WEBHOOK_API_KEY",  # noqa: S106 - env var name
                    priority=2,
                    active=True,
                    is_deleted=False,
                ),
                PaymentGatewayConfig(
                    provider="cash",
                    payment_method=PaymentMethod.CASH,
                    auth_scheme="STAFF_AUTH",
                    supported_currency="VND",
                    webhook_secret_ref=None,
                    priority=10,
                    active=True,
                    is_deleted=False,
                ),
            ]
        )
        db.commit()
        return True
    finally:
        db.close()


def main(argv: list[str] | None = None) -> None:
    """CLI entry point for Payment Service maintenance tasks."""
    parser = argparse.ArgumentParser(description="Payment Service CLI helper")
    parser.add_argument(
        "--seed-demo",
        action="store_true",
        help="Idempotently seed default SePay and cash payment gateway configs",
    )
    args = parser.parse_args(argv)
    if args.seed_demo:
        seed_default_gateways()
        return
    parser.error("Provide --seed-demo")


if __name__ == "__main__":
    main()
