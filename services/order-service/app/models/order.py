"""Order ORM model matching order-service-erd.puml and BR-011 dual-branch confirmation."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Integer, Numeric, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.order_priority import OrderPriority
from app.models.order_status import OrderStatus


class Order(Base, BaseEntity):
    """Dining order round entity linked to a table session, branch, and quote version."""

    __tablename__ = "orders"

    user_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    table_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    round_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[OrderStatus] = mapped_column(
        SQLEnum(OrderStatus),
        default=OrderStatus.PENDING,
        nullable=False,
        index=True,
    )
    priority: Mapped[OrderPriority] = mapped_column(
        SQLEnum(OrderPriority),
        default=OrderPriority.NORMAL,
        nullable=False,
    )
    subtotal_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    quote_version: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    payment_succeeded: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    stock_consumed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
