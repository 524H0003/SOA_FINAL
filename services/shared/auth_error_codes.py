"""Error code constants for AuthGuard implementations."""

from typing import Literal


class AuthErrorCodes:
    """Error codes and messages for authentication/authorization failures."""

    AUTH_REQUIRED: str
    INSUFFICIENT_PERMISSION: str
    BRANCH_SCOPE_FORBIDDEN: str
    DEFAULT_MESSAGES: dict[str, str]

    def __init__(self, variant: Literal["default", "alternative"] = "default") -> None:
        """Initialize error codes for the selected service variant."""
        if variant == "default":
            self.AUTH_REQUIRED = "AUTH_REQUIRED"
            self.INSUFFICIENT_PERMISSION = "INSUFFICIENT_PERMISSION"
            self.BRANCH_SCOPE_FORBIDDEN = "BRANCH_SCOPE_FORBIDDEN"
            self.DEFAULT_MESSAGES = {
                "AUTH_REQUIRED": "Authentication required",
                "INSUFFICIENT_PERMISSION": "Permission denied",
                "BRANCH_SCOPE_FORBIDDEN": "Action is outside your assigned branch",
            }
        else:
            self.AUTH_REQUIRED = "UNAUTHORIZED"
            self.INSUFFICIENT_PERMISSION = "FORBIDDEN"
            self.BRANCH_SCOPE_FORBIDDEN = "BRANCH_SCOPE_VIOLATION"
            self.DEFAULT_MESSAGES = {
                "UNAUTHORIZED": "Authentication required",
                "FORBIDDEN": "Insufficient permissions",
                "BRANCH_SCOPE_VIOLATION": "Operation outside assigned branch scope",
            }
