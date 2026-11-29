"""PortalConfigController exposing the customer home storefront configuration."""

from fastapi import Depends, Request
from fastapi_controllers import get, put, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE, PROMO_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.portal_config import PortalConfig
from app.schemas.portal_config.portal_config_body import PortalConfigBody


@router(prefix="/api/v1/portal-config")
class PortalConfigController:
    """Public read and MENU_MANAGE write of the home storefront configuration."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize PortalConfigController."""
        self.db = db
        self.auth = AuthGuard(auth_client)

    def _active(self) -> PortalConfig | None:
        """Return the most recently saved non-deleted config row."""
        return (
            self.db.query(PortalConfig)
            .filter(PortalConfig.is_deleted.is_(False))
            .order_by(PortalConfig.updated_at.desc())
            .first()
        )

    @get("", response_model=PortalConfigBody | None, summary="Get Home Storefront Config")
    async def get_config(self) -> PortalConfigBody | None:
        """Return saved storefront config, or null when never customized."""
        row = self._active()
        return PortalConfigBody.model_validate(row.config) if row is not None else None

    @put("", response_model=PortalConfigBody, summary="Save Home Storefront Config")
    async def save_config(self, body: PortalConfigBody, request: Request) -> PortalConfigBody:
        """Replace the storefront config (MENU_MANAGE or PROMO_MANAGE)."""
        claims = await self.auth.require_any_permission(request, [MENU_MANAGE, PROMO_MANAGE])
        row = self._active()
        payload = body.model_dump()
        if row is None:
            row = PortalConfig(config=payload, updated_by=claims.sub)
            self.db.add(row)
        else:
            row.config = payload
            row.updated_by = claims.sub
        self.db.commit()
        return body
