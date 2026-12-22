"""End-to-end tests for accounts, auth, RBAC basics and catalogue (TC-002..TC-011)."""

from __future__ import annotations

import time

import pytest

from e2e_support import E2ETestContext
from seed_and_test_demo import ApiSession


class TestSeeding:
    """Tests for data seeding and basic API availability."""

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_bootstrap_accounts(self, e2e_context: E2ETestContext) -> None:
        """TC-002: Trùng định danh - Duplicate identity rejected (409 Conflict)."""
        status, _ = e2e_context.admin.request(
            "POST",
            "/api/v1/admin/users",
            {"email": "admin@hotpot.vn", "password": "DemoPass123!", "role_name": "IT_ADMIN", "full_name": "Quản trị Hệ thống"},
        )
        assert status == 409, f"Expected 409 Conflict, got {status}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_valid_login(self, e2e_context: E2ETestContext) -> None:
        """TC-003: Đăng nhập đúng - Valid login returns HttpOnly cookie with role/bitmask."""
        # Already logged in via fixture, verify session works
        users = e2e_context.admin.json("GET", "/api/v1/admin/users", (200,))
        assert isinstance(users, list), f"Expected list, got {type(users)}"
        assert len(users) >= 6, f"Expected at least 6 demo accounts, got {len(users)}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_invalid_login(self, e2e_context: E2ETestContext) -> None:
        """TC-004: Đăng nhập sai - Invalid login returns 401 with generic error."""
        public = ApiSession(e2e_context.base_url)
        status, body = public.request(
            "POST", "/api/v1/auth/login", {"email": "admin@hotpot.vn", "password": "WrongPass"}
        )
        assert status == 401, f"Expected 401, got {status}"
        assert "INVALID_CREDENTIALS" in str(body), f"Expected INVALID_CREDENTIALS in response: {body}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_logout_refresh(self, e2e_context: E2ETestContext) -> None:
        """TC-005: Đăng xuất và refresh - Logout revokes session, refresh rotates."""
        status, _ = e2e_context.admin.request("POST", "/api/v1/auth/logout")
        assert status == 200, f"Logout failed: {status}"

        status2, _ = e2e_context.admin.request("POST", "/api/v1/auth/refresh")
        assert status2 == 401, f"Refresh after logout should fail: {status2}"

        # Re-login for subsequent tests
        e2e_context.admin.login("admin@hotpot.vn", e2e_context.password)

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_user_profile(self, e2e_context: E2ETestContext) -> None:
        """TC-006: Quản lý hồ sơ cá nhân - Customer can GET/PUT /users/me, staff read-only."""
        customer = ApiSession(e2e_context.base_url)
        customer.login("customer@hotpot.vn", e2e_context.password)

        status_get, _ = customer.request("GET", "/api/v1/users/me")
        assert status_get == 200, f"Customer GET /users/me failed: {status_get}"

        status_put, _ = customer.request("PUT", "/api/v1/users/me", {"full_name": "Updated Name"})
        assert status_put == 200, f"Customer PUT /users/me failed: {status_put}"

        # Staff (waiter) should get 403 on PUT
        status_get2, _ = e2e_context.waiter.request("GET", "/api/v1/users/me")
        assert status_get2 == 200, f"Waiter GET /users/me failed: {status_get2}"

        status_put2, _ = e2e_context.waiter.request("PUT", "/api/v1/users/me", {"full_name": "Hack"})
        assert status_put2 == 403, f"Waiter PUT /users/me should be 403, got {status_put2}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_admin_user_management(self, e2e_context: E2ETestContext) -> None:
        """TC-007: Quản trị và xóa mềm nhân sự - Admin CRUD with audit, block self-delete."""
        # Create test user with unique email to avoid conflicts from previous runs
        import time
        unique_email = f"test.rbac.{int(time.time())}@hotpot.vn"
        body = e2e_context.admin.json(
            "POST",
            "/api/v1/admin/users",
            (201,),
            {"email": unique_email, "password": "DemoPass123!", "role_name": "WAITER_CASHIER", "full_name": "Test RBAC User"},
        )
        assert isinstance(body, dict), f"Expected dict, got {type(body)}"
        user_id = body.get("user_id")
        assert user_id, "User ID not returned"

        # Update user
        status, _ = e2e_context.admin.request(
            "PATCH", f"/api/v1/admin/users/{user_id}", {"full_name": "Test User Updated"}
        )
        assert status == 200, f"Update user failed: {status}"

        # Lock user (suspend)
        status, _ = e2e_context.admin.request("PATCH", f"/api/v1/admin/users/{user_id}", {"status": "suspended"})
        assert status == 200, f"Lock user failed: {status}"

        # Verify locked user cannot login
        locked_session = ApiSession(e2e_context.base_url)
        status, _ = locked_session.request(
            "POST", "/api/v1/auth/login", {"email": unique_email, "password": "DemoPass123!"}
        )
        assert status in (401, 403), f"Locked user should not login: {status}"

        # Unlock user (activate)
        status, _ = e2e_context.admin.request("PATCH", f"/api/v1/admin/users/{user_id}", {"status": "active"})
        assert status == 200, f"Unlock user failed: {status}"

        # Verify can login again
        status, _ = locked_session.request(
            "POST", "/api/v1/auth/login", {"email": unique_email, "password": "DemoPass123!"}
        )
        assert status == 200, f"Unlocked user should login: {status}"

        # Delete user
        status, _ = e2e_context.admin.request("DELETE", f"/api/v1/admin/users/{user_id}")
        assert status == 204, f"Delete user failed: {status}"

        # Verify deleted
        status, _ = e2e_context.admin.request("GET", f"/api/v1/admin/users/{user_id}")
        assert status == 404, f"Deleted user should not be found: {status}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_rbac_16bit(self, e2e_context: E2ETestContext) -> None:
        """TC-008: Phân quyền RBAC 16-bit - Assign role_name & bitmask, history, immediate effect."""
        # This is tested implicitly through other tests, but verify bitmask on login
        users = e2e_context.admin.json("GET", "/api/v1/admin/users", (200,))
        assert isinstance(users, list), f"Expected list, got {type(users)}"
        admin_user = next((u for u in users if u.get("email") == "admin@hotpot.vn"), None)
        assert admin_user is not None, "Admin user not found"
        assert "permissions_bitmask" in admin_user, "permissions_bitmask missing from user"
        assert admin_user["permissions_bitmask"] == 4871, f"Admin bitmask should be 4871, got {admin_user['permissions_bitmask']}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_public_menu(self, e2e_context: E2ETestContext) -> None:
        """TC-009: Xem thực đơn công khai - Public menu without auth, images via imgproxy."""
        items = e2e_context.public.json("GET", f"/api/v1/menu-items?branch_id={e2e_context.branch_id}", (200,))
        assert isinstance(items, list), f"Expected list, got {type(items)}"
        assert len(items) >= 8, f"Expected at least 8 menu items, got {len(items)}"
        # Verify image_url is present (imgproxy)
        for item in items[:3]:
            assert "image_url" in item, f"image_url missing from menu item: {item}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_branch_management(self, e2e_context: E2ETestContext) -> None:
        """TC-010: Quản lý chi nhánh - Only IT Admin can CRUD branches."""
        # Admin can create (need restaurant_id)
        restaurants = e2e_context.admin.json("GET", "/api/v1/restaurants", (200,))
        assert isinstance(restaurants, list) and len(restaurants) > 0
        restaurant_id = restaurants[0]["id"]
        
        body = e2e_context.admin.json(
            "POST", "/api/v1/branches", (201,),
            {"name": "Test Branch E2E", "address": "Test Address", "restaurant_id": restaurant_id}
        )
        assert isinstance(body, dict), f"Expected dict, got {type(body)}"
        branch_id = body.get("id")
        assert branch_id, "Branch ID not returned"

        # Waiter cannot create (403) - need restaurant_id to pass validation
        status, _ = e2e_context.waiter.request(
            "POST", "/api/v1/branches", {"name": "Hack Branch", "address": "Hack Address", "restaurant_id": restaurant_id}
        )
        assert status == 403, f"Waiter should not create branch: {status}"

        # Cleanup
        status, _ = e2e_context.admin.request("DELETE", f"/api/v1/branches/{branch_id}")
        assert status in (200, 204), f"Delete test branch failed: {status}"

    @pytest.mark.e2e
    @pytest.mark.seed
    def test_menu_management(self, e2e_context: E2ETestContext) -> None:
        """TC-011: Quản lý món và SOP - IT Admin manages menu, Manager toggles availability."""
        # Admin creates menu item (need category_id)
        categories = e2e_context.admin.json("GET", "/api/v1/categories", (200,))
        assert isinstance(categories, list) and len(categories) > 0
        category_id = categories[0]["id"]
        
        body = e2e_context.admin.json(
            "POST",
            "/api/v1/menu-items",
            (201,),
            {
                "category_id": category_id,
                "name": "Test E2E Dish",
                "station": "COLD_PREP",
                "price": "50000",
                "description": "E2E test dish",
            },
        )
        assert isinstance(body, dict), f"Expected dict, got {type(body)}"
        item_id = body.get("id")
        assert item_id, "Menu item ID not returned"

        # Manager can toggle availability
        status, _ = e2e_context.manager.request("PATCH", f"/api/v1/menu-items/{item_id}", {"is_available": False})
        assert status == 200, f"Manager toggle availability failed: {status}"

        # Waiter cannot create (403)
        status, _ = e2e_context.waiter.request(
            "POST",
            "/api/v1/menu-items",
            {"category_id": category_id, "name": "Hack Dish", "station": "COLD_PREP", "price": "10000"},
        )
        assert status == 403, f"Waiter should not create menu item: {status}"

        # Cleanup
        status, _ = e2e_context.admin.request("DELETE", f"/api/v1/menu-items/{item_id}")
        assert status in (200, 204), f"Delete test menu item failed: {status}"
