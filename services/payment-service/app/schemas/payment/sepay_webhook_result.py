"""SePay webhook reconciliation result schema for UC-029 and UC-031."""

from pydantic import BaseModel


class SepayWebhookResult(BaseModel):
    """Response returned to sepay.vn webhook callback."""

    success: bool
    attempt_id: str | None = None
    status: str
    message: str
    session_closed: bool | None = None
    warning: str | None = None
