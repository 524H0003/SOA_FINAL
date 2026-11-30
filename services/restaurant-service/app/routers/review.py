"""ReviewController implementing UC-041 customer review submit and branch analytics."""

from fastapi import Depends, Query, Request, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import REPORT_VIEW
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.review.review_create_request import ReviewCreateRequest
from app.schemas.review.review_response import ReviewResponse
from app.schemas.review.review_summary_response import ReviewSummaryResponse
from app.services.review.review_service import ReviewService


@router(prefix="/api/v1/reviews")
class ReviewController:
    """Unified customer review endpoints at /api/v1/reviews (UC-041)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize ReviewController."""
        self.service = ReviewService(db)
        self.auth = AuthGuard(auth_client)

    @post(
        "",
        response_model=ReviewResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Submit Customer Review (UC-041)",
    )
    async def submit_review(self, body: ReviewCreateRequest) -> ReviewResponse:
        """Publicly accept a 1-5 star customer review for a valid branch."""
        return ReviewResponse.model_validate(self.service.submit(body))

    @get(
        "",
        response_model=ReviewSummaryResponse,
        summary="List and Summarize Customer Reviews (UC-041)",
    )
    async def list_reviews(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        rating: int | None = Query(None, ge=1, le=5),
    ) -> ReviewSummaryResponse:
        """Return branch-scoped reviews and average rating (REPORT_VIEW)."""
        claims = await self.auth.require_permission(request, REPORT_VIEW)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.list_reviews(branch_id=effective_branch, rating=rating)
