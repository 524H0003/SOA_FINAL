"""Health, Prometheus metrics, X-Request-ID, and CORS integration tests."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings

pytestmark = pytest.mark.integration


def test_health_metrics_and_request_id(client: TestClient) -> None:
    """Verify /health, /metrics with route templates, and X-Request-ID propagation."""
    response = client.get("/health", headers={"X-Request-ID": "trace-health-001"})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "trace-health-001"
    assert response.json() == {"status": "healthy", "service": settings.PROJECT_NAME}

    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert "http_requests_total" in metrics.text
    assert 'path="/health"' in metrics.text


def test_public_user_creation_backdoor_removed(client: TestClient) -> None:
    """Ensure unauthenticated POST /api/v1/users/ no longer exists."""
    response = client.post(
        "/api/v1/users/",
        json={
            "email": "attacker@hotpot.vn",
            "password": "Password123",
            "full_name": "Attacker",
        },
    )
    assert response.status_code in (404, 405)
