"""OrderItem ORM model matching order-service-erd.puml (UC-012, UC-017)."""

from decimal import Decimal

from app.core.database import Base
from app.models.kitchen_station import KitchenStation
from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class OrderItem(Base, BaseEntity):
    """Order line item storing price snapshot, modifier factor, KDS station, and ready flag."""

    __tablename__ = "order_items"

    order_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("orders.id"),
        nullable=False,
        index=True,
    )
    menu_item_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    menu_item_name: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    station: Mapped[KitchenStation] = mapped_column(
        SQLEnum(KitchenStation),
        default=KitchenStation.HOT_POT,
        nullable=False,
        index=True,
    )
    modifier_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    quantity_factor: Mapped[Decimal] = mapped_column(
        Numeric(6, 2),
        nullable=False,
        default=Decimal("1.00"),
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    item_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_ready: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="PENDING", nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
