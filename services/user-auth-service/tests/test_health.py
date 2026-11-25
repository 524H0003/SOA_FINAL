"""Health check tests for User & Auth Service."""

import pytest
from app.core.config import settings
from fastapi.testclient import TestClient

pytestmark = pytest.mark.unit


def test_health_check(client: TestClient) -> None:
    """Test the endpoint after real startup on an isolated memory database."""
    response = client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == settings.PROJECT_NAME
