"""TableSessionService implementing UC-010 open and UC-011 verified close."""

import secrets
from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.models.branch import Branch
from app.models.table import Table
from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus
from app.models.table_status import TableStatus
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest


class TableSessionService:
    """Manages dining table sessions with anti-IDOR QR tokens and settlement verification."""

    def __init__(
        self,
        db: Session,
        *,
        order_client: OrderClient | None = None,
        payment_client: PaymentClient | None = None,
    ) -> None:
        """Initialize TableSessionService with DB and peer HTTP clients."""
        self.db = db
        self.order_client = order_client or OrderClient()
        self.payment_client = payment_client or PaymentClient()

    def get_by_id(self, session_id: str) -> TableSession | None:
        """Return a non-deleted table session by UUID."""
        return (
            self.db.query(TableSession)
            .filter(TableSession.id == session_id, TableSession.is_deleted.is_(False))
            .first()
        )

    def get_open_by_qr_token(self, qr_token: str) -> TableSession | None:
        """Return an active OPEN table session matching an anti-IDOR qr_token."""
        return (
            self.db.query(TableSession)
            .filter(
                TableSession.qr_token == qr_token,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
        )

    def list_sessions(
        self,
        *,
        branch_id: str | None = None,
        table_id: str | None = None,
        session_status: TableSessionStatus | None = None,
        qr_token: str | None = None,
    ) -> list[TableSession]:
        """List non-deleted table sessions with optional filters."""
        query = self.db.query(TableSession).filter(TableSession.is_deleted.is_(False))
        if branch_id:
            query = query.filter(TableSession.branch_id == branch_id)
        if table_id:
            query = query.filter(TableSession.table_id == table_id)
        if session_status is not None:
            query = query.filter(TableSession.status == session_status)
        if qr_token:
            query = query.filter(TableSession.qr_token == qr_token)
        return query.order_by(TableSession.opened_at.desc()).all()

    def open_session(
        self,
        data: TableSessionOpenRequest,
        *,
        opened_by: str,
    ) -> tuple[TableSession, bool]:
        """Open a table session (UC-010), set table OCCUPIED, and generate qr_token.

        Returns:
            Tuple of (session, created_new) where created_new=False on idempotent AF 2b hit.
        """
        table = (
            self.db.query(Table)
            .filter(Table.id == data.table_id, Table.is_deleted.is_(False))
            .first()
        )
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        if table.branch_id != data.branch_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "TABLE_BRANCH_MISMATCH",
                    "message": "Table does not belong to the specified branch",
                },
            )
        branch = (
            self.db.query(Branch)
            .filter(Branch.id == data.branch_id, Branch.is_deleted.is_(False))
            .first()
        )
        if branch is None or not branch.is_serving:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "BRANCH_CLOSED", "message": "Branch is not currently serving"},
            )
        if table.status == TableStatus.OUT_OF_SERVICE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "TABLE_OUT_OF_SERVICE",
                    "message": "Table is currently out of service",
                },
            )

        existing = (
            self.db.query(TableSession)
            .filter(
                TableSession.table_id == table.id,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
        )
        if existing is not None:
            if data.idempotent:
                return existing, False
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "SESSION_ALREADY_OPEN",
                    "message": "Table already has an open dining session",
                    "details": {"active_session_id": existing.id},
                },
            )

        session = TableSession(
            table_id=table.id,
            branch_id=data.branch_id,
            qr_token=f"ses_{secrets.token_urlsafe(24)}",
            round_count=0,
            opened_by=opened_by,
            opened_at=datetime.now(UTC),
            status=TableSessionStatus.OPEN,
            is_deleted=False,
        )
        table.status = TableStatus.OCCUPIED
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session, True

    async def _find_blocking_orders(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None,
        request_id: str | None,
    ) -> list[str]:
        """Verify all non-cancelled orders in session are payment-settled and served/completed.

        If payment_succeeded is True, allow closing regardless of order status
        (paid orders can be closed).
        """
        orders = await self.order_client.get_session_orders(
            session_id,
            cookies=cookies,
            request_id=request_id,
        )
        blocking: list[str] = []
        for order in orders:
            normalized = order.status.upper()
            if normalized == "CANCELLED":
                continue
            # If payment succeeded, allow session close regardless of order status
            if order.payment_succeeded:
                continue
            if normalized not in {"COMPLETED", "SERVED"}:
                blocking.append(order.id)
                continue
            settled = await self.payment_client.is_order_settled(
                order.id,
                cookies=cookies,
                request_id=request_id,
            )
            if not settled:
                blocking.append(order.id)
        return blocking

    async def close_session(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> TableSession:
        """Close an open session (UC-011), revoke qr_token, and return table to AVAILABLE."""
        session = self.get_by_id(session_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Table session not found"},
            )
        if session.status != TableSessionStatus.OPEN:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "SESSION_ALREADY_CLOSED", "message": "Session is already closed"},
            )

        blocking_orders = await self._find_blocking_orders(
            session.id,
            cookies=cookies,
            request_id=request_id,
        )
        if blocking_orders:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "SESSION_HAS_UNSETTLED_ORDERS",
                    "message": "Cannot close session while incomplete or unpaid orders exist",
                    "details": {"blocking_order_ids": blocking_orders},
                },
            )

        session.status = TableSessionStatus.CLOSED
        session.closed_at = datetime.now(UTC)
        session.qr_token = f"revoked_{session.id}_{secrets.token_urlsafe(8)}"
        table = self.db.query(Table).filter(Table.id == session.table_id).first()
        if table is not None and table.status == TableStatus.OCCUPIED:
            table.status = TableStatus.AVAILABLE
        self.db.commit()
        self.db.refresh(session)
        return session
