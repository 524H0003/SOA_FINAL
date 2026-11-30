"""Public session status response used by the frontend to avoid probing protected APIs."""

from pydantic import BaseModel, ConfigDict


class SessionStatusResponse(BaseModel):
    """Non-sensitive snapshot describing whether an HttpOnly session is active."""

    authenticated: bool
    user_id: str | None = None
    email: str | None = None
    full_name: str | None = None
    phone: str | None = None
    role_name: str | None = None
    permissions_bitmask: int = 0
    branch_id: str | None = None

    model_config = ConfigDict(from_attributes=True)
