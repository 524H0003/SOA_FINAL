"""SessionService managing O(1)-indexed DB sessions, rotation, and revocation."""

from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.session import UserSession
from app.services.security.security_service import SecurityService


class SessionService:
    """Persistent session manager backed by the sessions table."""

    def __init__(self, db: Session) -> None:
        """Initialize SessionService with an active SQLAlchemy session."""
        self.db = db

    def create_session(
        self,
        *,
        user_id: str,
        refresh_token: str,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> UserSession:
        """Create and persist a new user session with configured refresh TTL."""
        now = datetime.now(UTC)
        expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        session = UserSession(
            user_id=user_id,
            session_hash=SecurityService.hash_refresh_token(refresh_token),
            expires_at=expires_at,
            last_seen_at=now,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def get_by_id(self, session_id: str) -> UserSession | None:
        """Lookup a session row by UUID."""
        return self.db.query(UserSession).filter(UserSession.id == session_id).first()

    def get_by_refresh_token(
        self,
        refresh_token: str,
        *,
        include_revoked: bool = False,
    ) -> UserSession | None:
        """Lookup a session in O(1) via indexed SHA-256 session_hash."""
        token_hash = SecurityService.hash_refresh_token(refresh_token)
        query = self.db.query(UserSession).filter(UserSession.session_hash == token_hash)
        if not include_revoked:
            query = query.filter(UserSession.revoked_at.is_(None))
        session = query.first()
        if session is None:
            return None
        if not include_revoked and not session.is_active():
            return None
        return session

    def touch_activity(self, session: UserSession) -> UserSession:
        """Update last_seen_at for sliding inactivity tracking (BR-003)."""
        session.last_seen_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(session)
        return session

    def revoke_session(self, session_id: str, reason: str = "Logged out") -> bool:
        """Revoke a specific session idempotently."""
        session = self.get_by_id(session_id)
        if session is None:
            return False
        if session.revoked_at is None:
            session.revoked_at = datetime.now(UTC)
            session.revoked_reason = reason
            self.db.commit()
        return True

    def revoke_all_sessions(self, user_id: str, reason: str = "Admin action") -> int:
        """Revoke every active session belonging to a user."""
        sessions = (
            self.db.query(UserSession)
            .filter(UserSession.user_id == user_id, UserSession.revoked_at.is_(None))
            .all()
        )
        now = datetime.now(UTC)
        for session in sessions:
            session.revoked_at = now
            session.revoked_reason = reason
        self.db.commit()
        return len(sessions)

    def list_user_sessions(self, user_id: str) -> list[UserSession]:
        """List all sessions recorded for a user."""
        return (
            self.db.query(UserSession)
            .filter(UserSession.user_id == user_id)
            .order_by(UserSession.created_at.desc())
            .all()
        )

    def cleanup_expired_sessions(self) -> int:
        """Remove expired session records past expires_at."""
        now = datetime.now(UTC)
        expired = self.db.query(UserSession).filter(UserSession.expires_at <= now).all()
        for session in expired:
            self.db.delete(session)
        self.db.commit()
        return len(expired)
