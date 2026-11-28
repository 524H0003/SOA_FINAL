"""TaxConfigController exposing branch VAT rates."""

from fastapi import Depends, Query, Request, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.tax_config.tax_config_create_request import TaxConfigCreateRequest
from app.schemas.tax_config.tax_config_response import TaxConfigResponse
from app.services.tax_config.tax_config_service import TaxConfigService


@router(prefix="/api/v1/tax-configs")
class TaxConfigController:
    """Branch VAT/tax configuration endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize TaxConfigController."""
        self.service = TaxConfigService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[TaxConfigResponse], summary="List Branch Tax Configs")
    async def list_tax_configs(
        self,
        branch_id: str | None = Query(None),
    ) -> list[TaxConfigResponse]:
        """Return effective branch tax configurations for Order quote calculation."""
        return [
            TaxConfigResponse.model_validate(cfg)
            for cfg in self.service.list_configs(branch_id=branch_id)
        ]

    @post(
        "",
        response_model=TaxConfigResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Branch Tax Config",
    )
    async def create_tax_config(
        self,
        body: TaxConfigCreateRequest,
        request: Request,
    ) -> TaxConfigResponse:
        """Create a branch tax rate configuration (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return TaxConfigResponse.model_validate(self.service.create(body))
