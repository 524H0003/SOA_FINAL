"""SessionResponse definition."""

from pydantic import BaseModel, ConfigDict


class SessionResponse(BaseModel):
    """Session response."""

    session_id: str
    user_id: str
    created_at: str
    last_seen: str
    refresh_expires_at: str
    revoked_at: str | None = None
    user_agent: str | None = None
    ip_address: str | None = None

    model_config = ConfigDict(from_attributes=True)
