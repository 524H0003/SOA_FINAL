"""UserAuditLog model recording sensitive staff management and RBAC actions."""

from __future__ import annotations

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UserAuditLog(Base, BaseEntity):
    """Audit trail entry for UC-004 and UC-005 administrative actions."""

    __tablename__ = "user_audit_logs"

    actor_user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    target_user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    details: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
