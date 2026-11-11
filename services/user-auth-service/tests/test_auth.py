"""Module kiểm thử (Unit & Integration Tests) cho User & Auth Service sử dụng pytest và unittest.mock."""

from typing import Dict, Any
from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient
import jwt

from app.main import app
from shared.config import settings
from shared.security.bitmask import Permissions

client: TestClient = TestClient(app)


def generate_mock_token(bitmask: int) -> str:
    """Hàm hỗ trợ tạo JWT token giả lập với bitmask permissions cụ thể phục vụ kiểm thử.

    Args:
        bitmask (int): Giá trị số nguyên biểu diễn quyền hạn bitmask.

    Returns:
        str: JWT access token đã được ký mã hóa.
    """
    payload: Dict[str, Any] = {
        "sub": "test-user-uuid",
        "email": "test@restaurant.com",
        "permissions_bitmask": bitmask
    }
    token: str = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token


def test_register_user_success() -> None:
    """Kiểm thử API đăng ký tài khoản thành công với dữ liệu hợp lệ."""
    payload: Dict[str, str] = {
        "email": "newuser@restaurant.com",
        "password": "securepassword123",
        "full_name": "Nguyen Van A",
        "phone": "0901122334"
    }

    response = client.post("/api/v1/auth/register", json=payload)
    
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == payload["email"]
    assert data["full_name"] == payload["full_name"]
    assert data["status"] == "active"


def test_login_success() -> None:
    """Kiểm thử API đăng nhập thành công trả về JWT token và bitmask."""
    payload: Dict[str, str] = {
        "email": "admin@restaurant.com",
        "password": "adminpassword"
    }

    response = client.post("/api/v1/auth/login", json=payload)

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert "permissions_bitmask" in data


def test_get_users_with_sufficient_bitmask_permission() -> None:
    """Kiểm thử truy cập danh sách người dùng thành công khi user có đủ bit quyền (USER_READ = 1)."""
    # Tạo token với quyền USER_READ (1)
    token: str = generate_mock_token(bitmask=Permissions.USER_READ)
    headers: Dict[str, str] = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/v1/auth/users", headers=headers)

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0


def test_get_users_forbidden_with_insufficient_bitmask_permission() -> None:
    """Kiểm thử từ chối truy cập (403 Forbidden) khi user không có bit quyền USER_READ."""
    # Tạo token KHÔNG có quyền USER_READ (ví dụ: chỉ có bit PROMO_MANAGE = 128)
    token: str = generate_mock_token(bitmask=Permissions.PROMO_MANAGE)
    headers: Dict[str, str] = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/v1/auth/users", headers=headers)

    assert response.status_code == 403
    assert "Insufficient permissions" in response.json()["detail"]


@patch("app.routers.auth_cbv.UserAuthCBV.assign_role")
def class_method_mock_test(mock_assign_role: MagicMock) -> None:
    """Kiểm thử sử dụng unittest.mock.patch để mock trực tiếp method trong Class-Based View."""
    mock_assign_role.return_value = {"status": "mocked_success", "assigned_bitmask": 15}

    token: str = generate_mock_token(bitmask=Permissions.USER_WRITE)
    headers: Dict[str, str] = {"Authorization": f"Bearer {token}"}
    payload: Dict[str, Any] = {
        "user_id": "uuid-target",
        "role_id": "role-uuid",
        "bitmask_permissions": 15
    }

    response = client.post("/api/v1/auth/roles/assign", json=payload, headers=headers)

    # Đảm bảo mock được gọi đúng cách
    assert response.status_code == 200
    assert response.json()["status"] == "mocked_success"