"""SessionResponse schema for admin session inspection."""

from pydantic import BaseModel, ConfigDict


class SessionResponse(BaseModel):
    """Serialized session record without exposing raw session hashes."""

    session_id: str
    user_id: str
    created_at: str
    last_seen_at: str
    expires_at: str
    revoked_at: str | None = None
    revoked_reason: str | None = None
    user_agent: str | None = None
    ip_address: str | None = None

    model_config = ConfigDict(from_attributes=True)
