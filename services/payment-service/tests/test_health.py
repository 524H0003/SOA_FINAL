"""Health check tests."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.unit


def test_health_check(client: TestClient) -> None:
    """Verify test health check behavior."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "Payment Microservice"
