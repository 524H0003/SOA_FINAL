"""ServiceCallController implementing UC-043 QR customer table calls and waiter resolution."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ORDER_CREATE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.service_call.service_call_create_request import ServiceCallCreateRequest
from app.schemas.service_call.service_call_response import ServiceCallResponse
from app.services.service_call.service_call_service import ServiceCallService


@router(prefix="/api/v1/service-calls")
class ServiceCallController:
    """Table assistance request endpoints (UC-043)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize ServiceCallController."""
        self.service = ServiceCallService(db)
        self.auth = AuthGuard(auth_client)

    @post(
        "",
        response_model=ServiceCallResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Raise Table Service Call via QR Session (UC-043)",
    )
    async def create_service_call(self, body: ServiceCallCreateRequest) -> ServiceCallResponse:
        """Accept a customer table assistance request authenticated by active qr_token."""
        return ServiceCallResponse.model_validate(self.service.create_call(body))

    @get(
        "",
        response_model=list[ServiceCallResponse],
        summary="List Branch Service Calls (UC-043)",
    )
    async def list_service_calls(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        resolved: bool | None = Query(None),
    ) -> list[ServiceCallResponse]:
        """List customer service calls for caller's branch (ORDER_CREATE)."""
        claims = await self.auth.require_permission(request, ORDER_CREATE)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        calls = self.service.list_calls(branch_id=effective_branch, resolved=resolved)
        return [ServiceCallResponse.model_validate(call) for call in calls]

    @patch(
        "/{call_id}/resolve",
        response_model=ServiceCallResponse,
        summary="Resolve Table Service Call (UC-043)",
    )
    async def resolve_service_call(self, call_id: str, request: Request) -> ServiceCallResponse:
        """Mark a service call resolved idempotently within branch scope (ORDER_CREATE)."""
        claims = await self.auth.require_permission(request, ORDER_CREATE)
        existing = self.service.get_by_id(call_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SERVICE_CALL_NOT_FOUND", "message": "Service call not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        resolved_call = self.service.resolve_call(call_id, resolved_by=claims.sub)
        return ServiceCallResponse.model_validate(resolved_call)
