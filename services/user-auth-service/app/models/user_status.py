"""UserStatus definition."""

from __future__ import annotations

import enum


class UserStatus(enum.StrEnum):
    """User account status."""

    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"
