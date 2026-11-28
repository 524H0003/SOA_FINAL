"""Receipt SQLAlchemy ORM model matching payment-service-erd.puml."""

from datetime import UTC, datetime

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Receipt(BaseEntity, Base):
    """Issued receipt tied 1-to-1 to a SUCCEEDED PaymentResult (UC-032, UC-033)."""

    __tablename__ = "receipts"

    result_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("payment_results.id"),
        unique=True,
        nullable=False,
    )
    receipt_no: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    template_version: Mapped[str] = mapped_column(String(20), nullable=False, default="v1")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
