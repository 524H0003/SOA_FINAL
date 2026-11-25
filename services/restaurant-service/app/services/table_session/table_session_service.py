"""Database CRUD operations for Table Session service."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus
from app.schemas.table_session.table_session_close_request import TableSessionCloseRequest
from app.schemas.table_session.table_session_open_request import TableSessionOpenRequest


class TableSessionService:
    """Service for table session operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the table session service."""
        self.db = db

    def get_by_id(self, session_id: str) -> TableSession | None:
        """Retrieve table session by ID."""
        return self.db.query(TableSession).filter(TableSession.id == session_id).first()

    def get_all(
        self, branch_id: str | None = None, status: TableSessionStatus | None = None
    ) -> list[TableSession]:
        """Retrieve all table sessions, optionally filtered by branch and status."""
        query = self.db.query(TableSession)
        if branch_id:
            query = query.filter(TableSession.branch_id == branch_id)
        if status:
            query = query.filter(TableSession.status == status)
        return query.all()

    def get_open_session_for_table(self, table_id: str) -> TableSession | None:
        """Get open session for a specific table."""
        return (
            self.db.query(TableSession)
            .filter(
                TableSession.table_id == table_id, TableSession.status == TableSessionStatus.OPEN
            )
            .first()
        )

    def open_session(self, data: TableSessionOpenRequest) -> TableSession:
        """Open a new table session."""
        # Check if table already has an open session
        existing = self.get_open_session_for_table(data.table_id)
        if existing:
            raise ValueError(f"Table {data.table_id} already has an open session")

        session = TableSession(
            table_id=data.table_id,
            branch_id=data.branch_id,
            opened_by=data.opened_by,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def close_session(self, session_id: str, data: TableSessionCloseRequest) -> TableSession | None:
        """Close a table session."""
        session = self.get_by_id(session_id)
        if not session:
            return None
        if session.status != TableSessionStatus.OPEN:
            raise ValueError(f"Session {session_id} is not open")

        session.status = TableSessionStatus.CLOSED
        session.closed_at = datetime.now(UTC)
        session.closed_by = data.closed_by
        self.db.commit()
        self.db.refresh(session)
        return session


def get_table_session_service(db: Session) -> TableSessionService:
    """Dependency to get TableSessionService instance."""
    return TableSessionService(db)
