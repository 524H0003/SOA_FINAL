"""PortalConfigController exposing public storefront read and Marketing/Admin update."""

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.portal_config import PortalConfig
from app.schemas.portal_config import PortalConfigPayload, PortalSlideSchema
from fastapi import Depends, Request
from fastapi_controllers import get, put, router
from sqlalchemy import select
from sqlalchemy.orm import Session

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import PROMO_MANAGE, USER_WRITE


@router(prefix="/api/v1/portal-config")
class PortalConfigController:
    """Customer home storefront banner and announcement configuration endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize PortalConfigController."""
        self.db = db
        self.auth = AuthGuard(auth_client)

    @get("", response_model=PortalConfigPayload | None, summary="Get Customer Portal Config")
    async def get_portal_config(self) -> PortalConfigPayload | None:
        """Return saved customer home storefront configuration, or None when not yet set."""
        row = self.db.scalar(select(PortalConfig).where(PortalConfig.config_key == "default"))
        if row is None:
            return None
        return PortalConfigPayload(
            slides=[PortalSlideSchema.model_validate(item) for item in (row.slides_json or [])],
            announcement_active=row.announcement_active,
            announcement_text=row.announcement_text,
        )

    @put("", response_model=PortalConfigPayload, summary="Save Customer Portal Config")
    async def save_portal_config(
        self,
        body: PortalConfigPayload,
        request: Request,
    ) -> PortalConfigPayload:
        """Save storefront banner slides and announcement (MARKETING or IT_ADMIN)."""
        await self.auth.require_any_permission(request, [PROMO_MANAGE, USER_WRITE])
        row = self.db.scalar(select(PortalConfig).where(PortalConfig.config_key == "default"))
        slides_data = [slide.model_dump() for slide in body.slides]
        if row is None:
            row = PortalConfig(
                config_key="default",
                slides_json=slides_data,
                announcement_active=body.announcement_active,
                announcement_text=body.announcement_text,
            )
            self.db.add(row)
        else:
            row.slides_json = slides_data
            row.announcement_active = body.announcement_active
            row.announcement_text = body.announcement_text
        self.db.commit()
        self.db.refresh(row)
        return PortalConfigPayload(
            slides=[PortalSlideSchema.model_validate(item) for item in (row.slides_json or [])],
            announcement_active=row.announcement_active,
            announcement_text=row.announcement_text,
        )
