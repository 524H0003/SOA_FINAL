"""Table router providing CRUD operations for tables."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.table_status import TableStatus
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.table.table_response import TableResponse
from app.schemas.table.table_update_request import TableUpdateRequest
from app.services.table.table_service import get_table_service


@router(prefix="/api/v1/tables")
class TableController:
    """Table controller for managing table operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the table controller."""
        self.tableService = get_table_service(db)

    @post(
        "/",
        response_model=TableResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Table",
    )
    async def create_table(self, body: TableCreateRequest) -> TableResponse:
        """Create a new table."""
        table = self.tableService.create(body)
        return TableResponse.model_validate(table)

    @get(
        "/",
        response_model=list[TableResponse],
        summary="Get All Tables",
    )
    async def get_tables(
        self, branch_id: str | None = None, status: str | None = None
    ) -> list[TableResponse]:
        """Retrieve all tables, optionally filtered by branch and status."""
        status_enum = TableStatus(status) if status else None
        return [
            TableResponse.model_validate(t)
            for t in self.tableService.get_all(branch_id, status_enum)
        ]

    @get(
        "/{table_id}",
        response_model=TableResponse,
        summary="Get Table by ID",
    )
    async def get_table(self, table_id: str) -> TableResponse:
        """Retrieve table by ID."""
        table = self.tableService.get_by_id(table_id)
        if not table:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Table not found",
            )
        return TableResponse.model_validate(table)

    @put(
        "/{table_id}",
        response_model=TableResponse,
        summary="Update Table",
    )
    async def update_table(self, table_id: str, body: TableUpdateRequest) -> TableResponse:
        """Update a table."""
        table = self.tableService.update(table_id, body)
        if not table:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Table not found",
            )
        return TableResponse.model_validate(table)

    @delete(
        "/{table_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Table",
    )
    async def delete_table(self, table_id: str) -> None:
        """Delete a table."""
        success = self.tableService.delete(table_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Table not found",
            )
