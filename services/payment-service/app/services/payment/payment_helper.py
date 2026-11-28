"""PaymentHelper for VietQR URLs, gateway config lookup, hold protection, and serialization."""

from datetime import UTC, date, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal
from urllib.parse import quote
from uuid import uuid4

from sqlalchemy.orm import Session

from app.clients.inventory_client import InventoryClient
from app.clients.order_snapshot import OrderSnapshot
from app.clients.promotion_client import PromotionClient
from app.core.config import settings
from app.models.payment_attempt import PaymentAttempt
from app.models.payment_gateway_config import PaymentGatewayConfig
from app.models.payment_method import PaymentMethod
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse

VN_TZ = timezone(timedelta(hours=7))
_ONLINE_METHODS = {PaymentMethod.ONLINE_SEPAY, PaymentMethod.BANK_TRANSFER, PaymentMethod.E_WALLET}


class PaymentHelper:
    """Shared payment utilities for formatting, gateway selection, and hold protection."""

    @staticmethod
    def quantize(amount: Decimal) -> Decimal:
        """Normalize monetary amounts to 2 decimal places."""
        return amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    @staticmethod
    def to_vn_date(value: datetime) -> date:
        """Convert a timestamp to a calendar date in Asia/Ho_Chi_Minh (UTC+7)."""
        aware = value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
        return aware.astimezone(VN_TZ).date()

    @staticmethod
    def generate_reference_code() -> str:
        """Generate a unique SePay VietQR reconciliation reference code (LALC + 10 hex)."""
        return f"LALC{uuid4().hex[:10].upper()}"

    @staticmethod
    def is_online_method(method: PaymentMethod) -> bool:
        """Return True when payment method uses online gateway / VietQR collection."""
        return method in _ONLINE_METHODS

    @staticmethod
    def build_sepay_qr_url(reference_code: str, amount: Decimal) -> str:
        """Construct a sepay.vn VietQR image URL using server-side locked amount."""
        amount_int = int(amount)
        acc = quote(settings.SEPAY_ACCOUNT_NUMBER)
        bank = quote(settings.SEPAY_BANK_CODE)
        des = quote(reference_code)
        return f"https://qr.sepay.vn/img?acc={acc}&bank={bank}&amount={amount_int}&des={des}"

    @staticmethod
    def select_gateway_config(
        db: Session,
        method: PaymentMethod,
        provider: str | None = None,
    ) -> PaymentGatewayConfig:
        """Select highest-priority active gateway config, seeding default if missing."""
        query = db.query(PaymentGatewayConfig).filter(
            PaymentGatewayConfig.payment_method == method,
            PaymentGatewayConfig.active.is_(True),
            PaymentGatewayConfig.is_deleted.is_(False),
        )
        if provider:
            query = query.filter(PaymentGatewayConfig.provider == provider.lower())
        config = query.order_by(PaymentGatewayConfig.priority.asc()).first()
        if config is not None:
            return config

        default_provider = (
            provider.lower() if provider else ("cash" if method == PaymentMethod.CASH else "sepay")
        )
        config = PaymentGatewayConfig(
            provider=default_provider,
            payment_method=method,
            auth_scheme="STAFF_AUTH" if method == PaymentMethod.CASH else "APIKEY",
            supported_currency="VND",
            webhook_secret_ref=None if method == PaymentMethod.CASH else "SEPAY_WEBHOOK_API_KEY",
            priority=10,
            active=True,
            is_deleted=False,
        )
        db.add(config)
        db.flush()
        return config

    @staticmethod
    async def protect_order_holds(
        order: OrderSnapshot,
        inventory_client: InventoryClient,
        promotion_client: PromotionClient,
        *,
        request_id: str | None = None,
    ) -> None:
        """Protect stock and voucher holds referenced by an order's active quote (UC-029)."""
        if order.active_quote is None:
            return
        refs = order.active_quote.hold_references
        stock_ids = refs.get("stock_hold_ids")
        if isinstance(stock_ids, list):
            for hold_id in stock_ids:
                if isinstance(hold_id, str) and hold_id:
                    await inventory_client.protect_hold(
                        hold_id,
                        order_id=order.id,
                        request_id=request_id,
                    )
        voucher_ids = refs.get("voucher_hold_ids")
        if isinstance(voucher_ids, list):
            for hold_id in voucher_ids:
                if isinstance(hold_id, str) and hold_id:
                    await promotion_client.protect_voucher_hold(
                        hold_id,
                        request_id=request_id,
                    )

    @staticmethod
    def serialize_attempt(
        attempt: PaymentAttempt,
        *,
        session_closed: bool | None = None,
        warning: str | None = None,
    ) -> PaymentAttemptResponse:
        """Serialize PaymentAttempt with optional VietQR link for online attempts."""
        is_online = PaymentHelper.is_online_method(attempt.method)
        qr_url = (
            PaymentHelper.build_sepay_qr_url(attempt.reference_code, attempt.amount)
            if is_online
            else None
        )
        return PaymentAttemptResponse(
            id=attempt.id,
            order_id=attempt.order_id,
            settlement_id=attempt.settlement_id,
            branch_id=attempt.branch_id,
            session_id=attempt.session_id,
            quote_version=attempt.quote_version,
            amount=attempt.amount,
            tip_amount=attempt.tip_amount,
            currency=attempt.currency,
            method=attempt.method,
            gateway_config_id=attempt.gateway_config_id,
            provider=attempt.provider,
            reference_code=attempt.reference_code,
            idempotency_key=attempt.idempotency_key,
            status=attempt.status,
            gateway_ref=attempt.gateway_ref,
            qr_url=qr_url,
            bank_code=settings.SEPAY_BANK_CODE if is_online else None,
            account_number=settings.SEPAY_ACCOUNT_NUMBER if is_online else None,
            account_name=settings.SEPAY_ACCOUNT_NAME if is_online else None,
            session_closed=session_closed,
            warning=warning,
            created_at=attempt.created_at,
            completed_at=attempt.completed_at,
        )
