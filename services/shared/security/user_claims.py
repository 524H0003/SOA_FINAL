"""User claims schema for authenticated sessions."""

from pydantic import BaseModel, ConfigDict


class UserClaims(BaseModel):
    """Authenticated user claims returned by session verification."""

    sub: str
    email: str
    role_name: str
    permissions_bitmask: int
    branch_id: str | None = None
    session_id: str | None = None
    exp: int
    iat: int | None = None

    model_config = ConfigDict(extra="ignore")
