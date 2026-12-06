"""ReviewService implementing UC-041 customer review submission and branch analytics."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.branch import Branch
from app.models.customer_review import CustomerReview
from app.schemas.review.review_create_request import ReviewCreateRequest
from app.schemas.review.review_response import ReviewResponse
from app.schemas.review.review_summary_response import ReviewSummaryResponse


class ReviewService:
    """Service for submitting and querying 1-5 star customer reviews (/api/v1/reviews)."""

    def __init__(self, db: Session) -> None:
        """Initialize ReviewService with DB session."""
        self.db = db

    def submit(self, data: ReviewCreateRequest) -> CustomerReview:
        """Store a validated 1-5 star review attached to an existing branch."""
        branch = (
            self.db.query(Branch)
            .filter(Branch.id == data.branch_id, Branch.is_deleted.is_(False))
            .first()
        )
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "INVALID_BRANCH", "message": "Branch does not exist"},
            )
        review = CustomerReview(
            branch_id=data.branch_id,
            table_number=data.table_number,
            order_id=data.order_id,
            customer_name=data.customer_name,
            customer_phone=data.customer_phone,
            rating=data.rating,
            topic=data.topic.strip(),
            comment=data.comment.strip() if data.comment else None,
            is_deleted=False,
        )
        self.db.add(review)
        self.db.commit()
        self.db.refresh(review)
        return review

    def list_reviews(
        self,
        *,
        branch_id: str | None = None,
        rating: int | None = None,
    ) -> ReviewSummaryResponse:
        """Return filtered customer reviews alongside count and rounded average rating."""
        query = self.db.query(CustomerReview).filter(CustomerReview.is_deleted.is_(False))
        if branch_id:
            query = query.filter(CustomerReview.branch_id == branch_id)
        if rating is not None:
            query = query.filter(CustomerReview.rating == rating)
        reviews = query.order_by(CustomerReview.created_at.desc()).all()
        total = len(reviews)
        avg = round(sum(r.rating for r in reviews) / total, 2) if total > 0 else 0.0
        return ReviewSummaryResponse(
            items=[ReviewResponse.model_validate(r) for r in reviews],
            total=total,
            average_rating=avg,
        )
