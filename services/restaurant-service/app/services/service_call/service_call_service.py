"""ServiceCallService implementing UC-043 QR customer table calls and waiter resolution."""

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.service_call import ServiceCall
from app.models.table import Table
from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus
from app.schemas.service_call.service_call_create_request import ServiceCallCreateRequest


class ServiceCallService:
    """Handles QR-authenticated table service calls and idempotent waiter resolution."""

    def __init__(self, db: Session) -> None:
        """Initialize ServiceCallService with DB session."""
        self.db = db

    def create_call(self, data: ServiceCallCreateRequest) -> ServiceCall:
        """Create a service call validated against an open QR table session."""
        request_type = data.request_type.strip()
        if not request_type:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "EMPTY_REQUEST_TYPE", "message": "request_type cannot be empty"},
            )
        session = (
            self.db.query(TableSession)
            .filter(
                TableSession.qr_token == data.qr_token,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
        )
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "INVALID_QR_SESSION",
                    "message": "Active table session not found for qr_token",
                },
            )
        table = self.db.query(Table).filter(Table.id == session.table_id).first()
        table_number = table.table_number if table is not None else "UNKNOWN"
        call = ServiceCall(
            branch_id=session.branch_id,
            session_id=session.id,
            table_number=table_number,
            request_type=request_type,
            resolved=False,
        )
        self.db.add(call)
        self.db.commit()
        self.db.refresh(call)
        return call

    def list_calls(
        self,
        *,
        branch_id: str | None = None,
        resolved: bool | None = None,
    ) -> list[ServiceCall]:
        """List service calls filtered by branch and resolution state."""
        query = self.db.query(ServiceCall)
        if branch_id:
            query = query.filter(ServiceCall.branch_id == branch_id)
        if resolved is not None:
            query = query.filter(ServiceCall.resolved.is_(resolved))
        return query.order_by(ServiceCall.created_at.desc()).all()

    def get_by_id(self, call_id: str) -> ServiceCall | None:
        """Retrieve a service call by UUID."""
        return self.db.query(ServiceCall).filter(ServiceCall.id == call_id).first()

    def resolve_call(self, call_id: str, *, resolved_by: str) -> ServiceCall:
        """Mark a service call resolved idempotently (UC-043 AF 4a)."""
        call = self.get_by_id(call_id)
        if call is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SERVICE_CALL_NOT_FOUND", "message": "Service call not found"},
            )
        if call.resolved:
            return call
        call.resolved = True
        call.resolved_by = resolved_by
        call.resolved_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(call)
        return call
