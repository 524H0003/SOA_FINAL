"""Database CRUD operations for Table service."""

from sqlalchemy.orm import Session

from app.models.table import Table
from app.models.table_status import TableStatus
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.table.table_update_request import TableUpdateRequest


class TableService:
    """Service for table CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the table service."""
        self.db = db

    def get_by_id(self, table_id: str) -> Table | None:
        """Retrieve table by ID."""
        return self.db.query(Table).filter(Table.id == table_id).first()

    def get_all(
        self, branch_id: str | None = None, status: TableStatus | None = None
    ) -> list[Table]:
        """Retrieve all tables, optionally filtered by branch and status."""
        query = self.db.query(Table)
        if branch_id:
            query = query.filter(Table.branch_id == branch_id)
        if status:
            query = query.filter(Table.status == status)
        return query.all()

    def create(self, data: TableCreateRequest) -> Table:
        """Create a new table."""
        table = Table(
            number=data.number,
            capacity=data.capacity,
            branch_id=data.branch_id,
        )
        self.db.add(table)
        self.db.commit()
        self.db.refresh(table)
        return table

    def update(self, table_id: str, data: TableUpdateRequest) -> Table | None:
        """Update a table."""
        table = self.get_by_id(table_id)
        if not table:
            return None
        if data.number is not None:
            table.number = data.number
        if data.capacity is not None:
            table.capacity = data.capacity
        if data.status is not None:
            table.status = TableStatus(data.status)
        self.db.commit()
        self.db.refresh(table)
        return table

    def delete(self, table_id: str) -> bool:
        """Delete a table."""
        table = self.get_by_id(table_id)
        if not table:
            return False
        self.db.delete(table)
        self.db.commit()
        return True


def get_table_service(db: Session) -> TableService:
    """Dependency to get TableService instance."""
    return TableService(db)
