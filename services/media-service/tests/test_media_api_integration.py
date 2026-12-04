"""Integration tests for media-service HTTP endpoints and RBAC."""

import pytest
from fastapi.testclient import TestClient
from tests.fake_storage import FakeStorage
from tests.mock_service_state import MockServiceState

from shared.security.bitmask import ROLE_BITMASKS


def _cookie_header(cookies: dict[str, str]) -> dict[str, str]:
    """Build a Cookie header without deprecated per-request cookie arguments."""
    return {"Cookie": "; ".join(f"{name}={value}" for name, value in cookies.items())}


@pytest.mark.integration
def test_health_endpoint_is_public(client: TestClient) -> None:
    """The service exposes the standard health endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["service"] == "Media Storage & Distribution Microservice"


@pytest.mark.integration
def test_upload_requires_authentication(client: TestClient) -> None:
    """Anonymous uploads are rejected."""
    response = client.post(
        "/api/v1/media/upload",
        files={"file": ("dish.png", b"image-bytes", "image/png")},
        data={"entity_type": "menu-items"},
    )
    assert response.status_code == 401


@pytest.mark.integration
def test_upload_requires_menu_manage_permission(
    client: TestClient,
    customer_cookies: dict[str, str],
) -> None:
    """Authenticated users without MENU_MANAGE cannot upload."""
    response = client.post(
        "/api/v1/media/upload",
        headers=_cookie_header(customer_cookies),
        files={"file": ("dish.png", b"image-bytes", "image/png")},
        data={"entity_type": "menu-items"},
    )
    assert response.status_code == 403


@pytest.mark.integration
def test_admin_can_upload_and_delete(
    client: TestClient,
    admin_cookies: dict[str, str],
    storage: FakeStorage,
) -> None:
    """An authorized admin can upload and delete an object."""
    upload_response = client.post(
        "/api/v1/media/upload",
        headers=_cookie_header(admin_cookies),
        files={"file": ("dish.png", b"image-bytes", "image/png")},
        data={"entity_type": "menu-items"},
    )
    assert upload_response.status_code == 201
    payload = upload_response.json()
    assert payload["object_key"] in storage.objects
    assert payload["public_url"].startswith("http://localhost/media/insecure/plain/s3://")

    delete_response = client.request(
        "DELETE",
        "/api/v1/media",
        headers=_cookie_header(admin_cookies),
        params={"object_key": payload["object_key"]},
    )
    assert delete_response.status_code == 200
    assert delete_response.json() == {"object_key": payload["object_key"], "deleted": True}
    assert payload["object_key"] not in storage.objects


@pytest.mark.integration
def test_delete_missing_object_returns_not_found(
    client: TestClient,
    admin_cookies: dict[str, str],
) -> None:
    """Deleting an unknown object returns a stable not-found error."""
    response = client.request(
        "DELETE",
        "/api/v1/media",
        headers=_cookie_header(admin_cookies),
        params={"object_key": "menu-items/2026/01/missing.png"},
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "MEDIA_NOT_FOUND"


@pytest.mark.integration
def test_metrics_endpoint_is_available(client: TestClient) -> None:
    """Prometheus metrics are exposed for monitoring."""
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "http_requests_total" in response.text


@pytest.mark.integration
def test_auth_state_registers_claims() -> None:
    """The auth mock registers claims used by endpoint tests."""
    state = MockServiceState()
    cookies = state.register_token(
        "token",
        role_name="IT_ADMIN",
        permissions_bitmask=ROLE_BITMASKS["IT_ADMIN"],
    )
    assert cookies == {"access_token": "token"}
    assert state.tokens["token"].role_name == "IT_ADMIN"
