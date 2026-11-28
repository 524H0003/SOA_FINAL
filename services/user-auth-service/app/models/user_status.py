"""UserStatus enumeration matching user-state.puml."""

from __future__ import annotations

import enum


class UserStatus(enum.StrEnum):
    """Lifecycle status of a user account."""

    ACTIVE = "active"
    SUSPENDED = "suspended"
    DELETED = "deleted"
