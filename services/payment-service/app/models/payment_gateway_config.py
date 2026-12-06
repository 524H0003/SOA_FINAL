"""PaymentGatewayConfig SQLAlchemy ORM model matching payment-service-erd.puml."""

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.payment_method import PaymentMethod


class PaymentGatewayConfig(BaseEntity, Base):
    """Gateway routing and webhook authentication configuration (UC-028, UC-029)."""

    __tablename__ = "payment_gateway_configs"

    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    payment_method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, native_enum=False, length=20),
        nullable=False,
    )
    auth_scheme: Mapped[str] = mapped_column(String(20), nullable=False, default="APIKEY")
    supported_currency: Mapped[str] = mapped_column(String(3), nullable=False, default="VND")
    webhook_secret_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
