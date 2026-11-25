"""CampaignStatus definition."""

from __future__ import annotations

import enum


class CampaignStatus(enum.StrEnum):
    """Campaign status enumeration."""

    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    ENDED = "ended"
    ARCHIVED = "archived"
