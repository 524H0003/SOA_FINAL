"""TableSessionController implementing UC-010 open and UC-011 verified close."""

from fastapi import Depends, Header, HTTPException, Query, Request, Response, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ORDER_CREATE, PAYMENT_MAN
from sqlalchemy.orm import Session

from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.table_session_status import TableSessionStatus
from app.routers.branch import get_order_client
from app.schemas.table_session.table_session_close_request import TableSessionCloseRequest
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest
from app.schemas.table_session.table_session_response import TableSessionResponse
from app.services.table_session.table_session_service import TableSessionService


def get_payment_client() -> PaymentClient:
    """Dependency factory returning a PaymentClient instance."""
    return PaymentClient()


@router(prefix="/api/v1/table-sessions")
class TableSessionController:
    """Table session open, close, and lookup endpoints (UC-010, UC-011)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        order_client: OrderClient = Depends(get_order_client),
        payment_client: PaymentClient = Depends(get_payment_client),
    ) -> None:
        """Initialize TableSessionController."""
        self.service = TableSessionService(
            db,
            order_client=order_client,
            payment_client=payment_client,
        )
        self.auth = AuthGuard(auth_client)

    @post(
        "/open",
        response_model=TableSessionResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Open Table Session (UC-010)",
    )
    async def open_session(
        self,
        body: TableSessionOpenRequest,
        request: Request,
        response: Response,
    ) -> TableSessionResponse:
        """Open a table session, transition table to OCCUPIED, and return anti-IDOR qr_token."""
        claims = await self.auth.require_permission(request, ORDER_CREATE)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        session, created = self.service.open_session(body, opened_by=claims.sub)
        if not created:
            response.status_code = status.HTTP_200_OK
        return TableSessionResponse.model_validate(session)

    @post(
        "/close",
        response_model=TableSessionResponse,
        status_code=status.HTTP_200_OK,
        summary="Close Table Session After Settlement Verification (UC-011)",
    )
    async def close_session(
        self,
        body: TableSessionCloseRequest,
        request: Request,
        x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> TableSessionResponse:
        """Verify zero unpaid/incomplete orders via Order & Payment Services, then close session."""
        existing = self.service.get_by_id(body.session_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Table session not found"},
            )
        is_qr_owner = bool(x_session_token and existing.qr_token == x_session_token)
        if not is_qr_owner:
            claims = await self.auth.require_any_permission(request, [ORDER_CREATE, PAYMENT_MAN])
            self.auth.enforce_branch_scope(claims, existing.branch_id)
        request_id = getattr(request.state, "request_id", None)
        closed = await self.service.close_session(
            body.session_id,
            cookies=dict(request.cookies),
            request_id=str(request_id) if request_id is not None else None,
        )
        return TableSessionResponse.model_validate(closed)

    @get("", response_model=list[TableSessionResponse], summary="List Table Sessions")
    async def list_sessions(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        table_id: str | None = Query(None),
        session_status: TableSessionStatus | None = Query(None, alias="status"),
        qr_token: str | None = Query(None),
    ) -> list[TableSessionResponse]:
        """List sessions; QR token lookup is public for Order/Customer, else requires staff auth."""
        if qr_token is not None:
            sessions = self.service.list_sessions(
                qr_token=qr_token,
                session_status=TableSessionStatus.OPEN,
            )
            return [TableSessionResponse.model_validate(s) for s in sessions]

        claims = await self.auth.verify(request)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        sessions = self.service.list_sessions(
            branch_id=effective_branch,
            table_id=table_id,
            session_status=session_status,
        )
        return [TableSessionResponse.model_validate(s) for s in sessions]

    @get("/{session_id}", response_model=TableSessionResponse, summary="Get Table Session")
    async def get_session(self, session_id: str, request: Request) -> TableSessionResponse:
        """Retrieve a table session within branch scope."""
        claims = await self.auth.verify(request)
        session = self.service.get_by_id(session_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Table session not found"},
            )
        self.auth.enforce_branch_scope(claims, session.branch_id)
        return TableSessionResponse.model_validate(session)
