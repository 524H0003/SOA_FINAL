"""Stock Issue controller providing CRUD operations for stock issues."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.stock.stock_issue_create_request import StockIssueCreateRequest
from app.schemas.stock.stock_issue_response import StockIssueResponse
from app.services.stock.stock_issue_service import StockIssueService


@router(prefix="/stock-issues", tags=["Stock Issues"])
class StockIssueController:
    """Stock Issue controller for managing stock issue operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the stock issue controller."""
        self.stockIssueService = StockIssueService(db)

    @post(
        "",
        response_model=StockIssueResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Stock Issue",
    )
    def create_stock_issue(self, request: StockIssueCreateRequest) -> StockIssueResponse:
        """Create a new stock issue."""
        issue = self.stockIssueService.create_stock_issue(request)
        return StockIssueResponse.model_validate(issue)

    @get(
        "",
        response_model=list[StockIssueResponse],
        summary="List All Stock Issues",
    )
    def list_stock_issues(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[StockIssueResponse]:
        """List all stock issues."""
        issues = self.stockIssueService.list_stock_issues(skip, limit)
        return [StockIssueResponse.model_validate(i) for i in issues]

    @get(
        "/{issue_id}",
        response_model=StockIssueResponse,
        summary="Get Stock Issue by ID",
    )
    def get_stock_issue(self, issue_id: str) -> StockIssueResponse:
        """Get stock issue by ID."""
        issue = self.stockIssueService.get_stock_issue(issue_id)
        if not issue:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Stock issue not found"
            )
        return StockIssueResponse.model_validate(issue)
