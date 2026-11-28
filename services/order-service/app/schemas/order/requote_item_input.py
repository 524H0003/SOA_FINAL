"""RequoteItemInput schema representing replacement items in UC-015."""

from pydantic import BaseModel, ConfigDict, Field


class RequoteItemInput(BaseModel):
    """Replacement dish quantity, optional modifier, and kitchen note for requote."""

    menu_item_id: str = Field(..., min_length=1, max_length=36)
    quantity: int = Field(..., ge=1, le=99)
    modifier_name: str | None = Field(default=None, max_length=100)
    item_note: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")
