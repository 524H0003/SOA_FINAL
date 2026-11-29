"""Portal config request/response schemas for the customer home storefront."""

from pydantic import BaseModel, ConfigDict, Field


class PortalSlide(BaseModel):
    """One banner slide shown in the home carousel."""

    title: str = Field(max_length=200)
    subtitle: str = Field(default="", max_length=500)
    badge_text: str = Field(default="", max_length=100)
    image_url: str = Field(default="", max_length=1000)

    model_config = ConfigDict(extra="forbid")


class PortalEvent(BaseModel):
    """One upcoming event card shown on the home page."""

    id: str = Field(max_length=64)
    title: str = Field(max_length=200)
    schedule_text: str = Field(default="", max_length=200)
    location_text: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=1000)
    perk_text: str = Field(default="", max_length=200)
    image_url: str = Field(default="", max_length=1000)

    model_config = ConfigDict(extra="forbid")


class PortalConfigBody(BaseModel):
    """Full storefront configuration payload (request and response)."""

    slides: list[PortalSlide] = Field(default_factory=list, max_length=20)
    events: list[PortalEvent] = Field(default_factory=list, max_length=50)
    announcement_active: bool = False
    announcement_text: str = Field(default="", max_length=500)

    model_config = ConfigDict(extra="forbid")
