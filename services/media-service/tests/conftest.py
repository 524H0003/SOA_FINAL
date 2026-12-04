"""Pytest configuration and shared fixtures for Media Storage Service tests."""

import asyncio
from collections.abc import Generator

import httpx
import pytest
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.dependencies import get_media_service
from app.main import app
from app.services.media_service import MediaService
from fastapi.testclient import TestClient
from tests.fake_storage import FakeStorage
from tests.mock_service_state import MockServiceState

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ROLE_BITMASKS


@pytest.fixture
def storage() -> FakeStorage:
    """Provide an empty in-memory object storage double."""
    return FakeStorage()


@pytest.fixture
def service(storage: FakeStorage) -> MediaService:
    """Provide the media domain service backed by the storage double."""
    return MediaService(settings, storage)


@pytest.fixture
def auth_state() -> MockServiceState:
    """Provide a mutable mock User Auth Service token registry."""
    return MockServiceState()


@pytest.fixture
def client(
    service: MediaService,
    auth_state: MockServiceState,
) -> Generator[TestClient, None, None]:
    """Provide a TestClient with media and auth dependencies overridden."""
    auth_http = httpx.AsyncClient(
        base_url="http://auth.test",
        transport=auth_state.auth_transport(),
    )
    app.dependency_overrides[get_media_service] = lambda: service
    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_media_service, None)
        app.dependency_overrides.pop(get_user_auth_client, None)
        asyncio.run(auth_http.aclose())


@pytest.fixture
def admin_cookies(auth_state: MockServiceState) -> dict[str, str]:
    """Register and return cookies for an IT_ADMIN session."""
    return auth_state.register_token(
        "media_admin",
        role_name="IT_ADMIN",
        permissions_bitmask=ROLE_BITMASKS["IT_ADMIN"],
        branch_id=None,
        sub="media-admin-1",
    )


@pytest.fixture
def customer_cookies(auth_state: MockServiceState) -> dict[str, str]:
    """Register and return cookies for a CUSTOMER session."""
    return auth_state.register_token(
        "media_customer",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
        sub="media-customer-1",
    )
