"""Table session router providing operations for table sessions."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.table_session_status import TableSessionStatus
from app.schemas.table_session.table_session_close_request import TableSessionCloseRequest
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest
from app.schemas.table_session.table_session_response import TableSessionResponse
from app.services.table_session.table_session_service import get_table_session_service


@router(prefix="/api/v1/table-sessions")
class TableSessionController:
    """Table session controller for managing table session operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the table session controller."""
        self.tableSessionService = get_table_session_service(db)

    @post(
        "/",
        response_model=TableSessionResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Open Table Session",
    )
    async def open_session(self, body: TableSessionOpenRequest) -> TableSessionResponse:
        """Open a new table session."""
        try:
            session = self.tableSessionService.open_session(body)
            return TableSessionResponse.model_validate(session)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None

    @get(
        "/",
        response_model=list[TableSessionResponse],
        summary="Get All Table Sessions",
    )
    async def get_sessions(
        self, branch_id: str | None = None, status: str | None = None
    ) -> list[TableSessionResponse]:
        """Retrieve all table sessions, optionally filtered by branch and status."""
        status_enum = TableSessionStatus(status) if status else None
        return [
            TableSessionResponse.model_validate(s)
            for s in self.tableSessionService.get_all(branch_id, status_enum)
        ]

    @get(
        "/{session_id}",
        response_model=TableSessionResponse,
        summary="Get Table Session by ID",
    )
    async def get_session(self, session_id: str) -> TableSessionResponse:
        """Retrieve table session by ID."""
        session = self.tableSessionService.get_by_id(session_id)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Table session not found",
            )
        return TableSessionResponse.model_validate(session)

    @put(
        "/{session_id}/close",
        response_model=TableSessionResponse,
        summary="Close Table Session",
    )
    async def close_session(
        self, session_id: str, body: TableSessionCloseRequest
    ) -> TableSessionResponse:
        """Close a table session."""
        try:
            session = self.tableSessionService.close_session(session_id, body)
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Table session not found",
                )
            return TableSessionResponse.model_validate(session)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None
