"""Schemas for customer storefront portal configuration."""

from pydantic import BaseModel, Field


class PortalSlideSchema(BaseModel):
    """Single banner slide displayed in customer home HeroShowcase."""

    title: str = Field(..., min_length=1, max_length=200)
    subtitle: str = Field(default="", max_length=500)
    badge_text: str = Field(default="", max_length=100)
    image_url: str = Field(..., min_length=1, max_length=20000)


class PortalConfigPayload(BaseModel):
    """Customer home storefront configuration payload."""

    slides: list[PortalSlideSchema] = Field(default_factory=list)
    announcement_active: bool = False
    announcement_text: str = Field(default="", max_length=500)
