"""TableService implementing UC-010 table CRUD, QR tokens, area views, and operations."""

import secrets

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.branch import Branch
from app.models.table import Table
from app.models.table_operation import TableOperation
from app.models.table_operation_type import TableOperationType
from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus
from app.models.table_status import TableStatus
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.table.table_operation_request import TableOperationRequest
from app.schemas.table.table_response import TableResponse
from app.schemas.table.table_update_request import TableUpdateRequest


class TableService:
    """Dining table management enforcing uniqueness, active-session guards, and operations."""

    def __init__(self, db: Session) -> None:
        """Initialize TableService with DB session."""
        self.db = db

    def get_by_id(self, table_id: str) -> Table | None:
        """Return a non-deleted table by UUID."""
        return (
            self.db.query(Table).filter(Table.id == table_id, Table.is_deleted.is_(False)).first()
        )

    def _get_open_session(self, table_id: str) -> TableSession | None:
        """Return the active OPEN session for a table if one exists."""
        return (
            self.db.query(TableSession)
            .filter(
                TableSession.table_id == table_id,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
        )

    def to_response(
        self, table: Table, active_session: TableSession | None = None
    ) -> TableResponse:
        """Serialize a Table paired with its active session metadata."""
        return TableResponse(
            id=table.id,
            branch_id=table.branch_id,
            table_number=table.table_number,
            area_name=table.area_name,
            qr_token=table.qr_token,
            capacity=table.capacity,
            status=table.status,
            active_session_id=active_session.id if active_session else None,
            active_session_qr_token=active_session.qr_token if active_session else None,
            created_at=table.created_at,
            updated_at=table.updated_at,
        )

    def list_tables(
        self,
        *,
        branch_id: str | None = None,
        area_name: str | None = None,
        table_status: TableStatus | None = None,
    ) -> list[TableResponse]:
        """List non-deleted tables enriched with active session IDs and QR tokens."""
        query = self.db.query(Table).filter(Table.is_deleted.is_(False))
        if branch_id:
            query = query.filter(Table.branch_id == branch_id)
        if area_name:
            query = query.filter(Table.area_name == area_name)
        if table_status is not None:
            query = query.filter(Table.status == table_status)
        tables = query.order_by(Table.area_name.asc(), Table.table_number.asc()).all()
        if not tables:
            return []
        table_ids = [t.id for t in tables]
        open_sessions = (
            self.db.query(TableSession)
            .filter(
                TableSession.table_id.in_(table_ids),
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .all()
        )
        session_by_table = {s.table_id: s for s in open_sessions}
        return [self.to_response(t, session_by_table.get(t.id)) for t in tables]

    def create(self, data: TableCreateRequest) -> TableResponse:
        """Create a table with unique table_number per branch and anti-IDOR QR token."""
        branch = (
            self.db.query(Branch)
            .filter(Branch.id == data.branch_id, Branch.is_deleted.is_(False))
            .first()
        )
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        duplicate = (
            self.db.query(Table)
            .filter(
                Table.branch_id == data.branch_id,
                Table.table_number == data.table_number,
                Table.is_deleted.is_(False),
            )
            .first()
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "TABLE_NUMBER_EXISTS",
                    "message": f"Table '{data.table_number}' already exists in this branch",
                },
            )
        table = Table(
            branch_id=data.branch_id,
            table_number=data.table_number,
            area_name=data.area_name,
            capacity=data.capacity,
            status=data.status,
            is_deleted=False,
        )
        self.db.add(table)
        self.db.commit()
        self.db.refresh(table)
        return self.to_response(table)

    def _ensure_unique_table_number(
        self,
        branch_id: str,
        table_number: str,
        exclude_table_id: str | None = None,
    ) -> None:
        """Raise 409 if another non-deleted table in the branch uses table_number."""
        query = self.db.query(Table).filter(
            Table.branch_id == branch_id,
            Table.table_number == table_number,
            Table.is_deleted.is_(False),
        )
        if exclude_table_id is not None:
            query = query.filter(Table.id != exclude_table_id)
        if query.first() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "TABLE_NUMBER_EXISTS",
                    "message": f"Table '{table_number}' already exists in this branch",
                },
            )

    def update(self, table_id: str, data: TableUpdateRequest) -> TableResponse:
        """Update table configuration, area, QR token, or cancel RESERVED status."""
        table = self.get_by_id(table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        active_session = self._get_open_session(table.id)
        if active_session is not None and (
            data.table_number is not None
            or data.status in (TableStatus.AVAILABLE, TableStatus.OUT_OF_SERVICE)
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "TABLE_HAS_ACTIVE_SESSION",
                    "message": "Cannot rename or release a table with an active session",
                },
            )
        if data.table_number is not None and data.table_number != table.table_number:
            self._ensure_unique_table_number(table.branch_id, data.table_number, table.id)
            table.table_number = data.table_number
        if data.area_name is not None:
            table.area_name = data.area_name
        if data.capacity is not None:
            table.capacity = data.capacity
        if data.status is not None:
            table.status = data.status
        if data.regenerate_qr:
            table.qr_token = f"tbl_{secrets.token_urlsafe(24)}"
        self.db.commit()
        self.db.refresh(table)
        return self.to_response(table, active_session)

    def soft_delete(self, table_id: str) -> None:
        """Soft-delete a table when no active session is open (BR-017)."""
        table = self.get_by_id(table_id)
        if table is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Table not found"},
            )
        if self._get_open_session(table.id) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "TABLE_HAS_ACTIVE_SESSION",
                    "message": "Cannot delete a table with an active session",
                },
            )
        table.is_deleted = True
        self.db.commit()

    def execute_operation(
        self,
        data: TableOperationRequest,
        *,
        operated_by: str,
    ) -> TableOperation:
        """Execute and audit MERGE, TRANSFER, or SPLIT on dining tables (UC-010)."""
        source = self.get_by_id(data.table_id)
        if source is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "TABLE_NOT_FOUND", "message": "Source table not found"},
            )
        source_session = self._get_open_session(source.id)
        target: Table | None = None
        if data.target_table_id is not None:
            target = self.get_by_id(data.target_table_id)
            if target is None or target.branch_id != source.branch_id:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={"code": "TARGET_TABLE_INVALID", "message": "Target table invalid"},
                )

        if data.operation_type == TableOperationType.TRANSFER:
            if target is None or source_session is None or target.status != TableStatus.AVAILABLE:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "TRANSFER_CONFLICT",
                        "message": "Transfer requires an open source session and AVAILABLE target",
                    },
                )
            source_session.table_id = target.id
            source.status = TableStatus.AVAILABLE
            target.status = TableStatus.OCCUPIED

        operation = TableOperation(
            table_id=source.id,
            target_table_id=target.id if target else None,
            operation_type=data.operation_type,
            session_id=source_session.id if source_session else None,
            operated_by=operated_by,
        )
        self.db.add(operation)
        self.db.commit()
        self.db.refresh(operation)
        return operation
