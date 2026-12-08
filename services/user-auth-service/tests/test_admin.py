"""Integration tests for UC-004 staff management and UC-005 16-bit RBAC."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_audit_log import UserAuditLog

pytestmark = pytest.mark.integration


def _login(client: TestClient, email: str, password: str) -> None:
    """Authenticate test client via real /api/v1/auth/login cookie flow."""
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200


def test_admin_permissions_catalog_and_rbac_guard(
    client: TestClient,
    admin_user: User,
    registered_user: User,
) -> None:
    """UC-005: Catalog exposes 16-bit flags; non-admin receives 403."""
    _login(client, registered_user.email, "Password123")
    assert client.get("/api/v1/admin/permissions/catalog").status_code == 403

    _login(client, admin_user.email, "AdminPass123")
    catalog_resp = client.get("/api/v1/admin/permissions/catalog")
    assert catalog_resp.status_code == 200
    body = catalog_resp.json()
    assert body["bit_width"] == 16
    assert len(body["permissions"]) == 14
    roles_by_name = {role["role_name"]: role["role_bitmask"] for role in body["roles"]}
    assert roles_by_name["CUSTOMER"] == 1
    assert roles_by_name["WAITER_CASHIER"] == 73
    assert roles_by_name["KITCHEN_KDS"] == 17
    assert roles_by_name["MARKETING"] == 129
    assert roles_by_name["MANAGER"] == 13417
    assert roles_by_name["IT_ADMIN"] == 6919


def test_admin_staff_crud_guards_and_audit(
    client: TestClient,
    admin_user: User,
    db_session: Session,
) -> None:
    """UC-004: Provision staff, filter list, suspend revoking sessions, soft-delete guards."""
    _login(client, admin_user.email, "AdminPass123")

    # Create staff member in branch-q1
    created = client.post(
        "/api/v1/admin/users",
        json={
            "email": "waiter.q1@hotpot.vn",
            "phone": "0908111222",
            "password": "StaffPassword123",
            "full_name": "Waiter Q1",
            "role_name": "WAITER_CASHIER",
            "branch_id": "branch-q1",
        },
    )
    assert created.status_code == 201
    staff_id = created.json()["user_id"]
    assert created.json()["permissions_bitmask"] == 73
    assert created.json()["branch_id"] == "branch-q1"

    # SQL-level filters work
    listed = client.get("/api/v1/admin/users?branch_id=branch-q1&role_name=WAITER_CASHIER&q=Waiter")
    assert listed.status_code == 200
    assert [u["user_id"] for u in listed.json()] == [staff_id]

    # Self-delete, self-escalation, & last IT_ADMIN suspend/demote are blocked
    assert client.delete(f"/api/v1/admin/users/{admin_user.id}").status_code == 403
    assert (
        client.patch(
            f"/api/v1/admin/users/{admin_user.id}",
            json={"status": "suspended"},
        ).status_code
        == 409
    )
    assert (
        client.post(
            f"/api/v1/admin/users/{admin_user.id}/role",
            json={"role_name": "MANAGER"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/v1/admin/users/{admin_user.id}/role",
            json={"role_name": "CUSTOMER"},
        ).status_code
        == 403
    )

    # Suspend staff and verify status update + audit
    suspended = client.patch(
        f"/api/v1/admin/users/{staff_id}",
        json={"status": "suspended", "reason": "Shift ended"},
    )
    assert suspended.status_code == 200
    assert suspended.json()["status"] == "suspended"
    assert suspended.json()["is_active"] is False

    # Soft delete staff removes from active directory
    assert client.delete(f"/api/v1/admin/users/{staff_id}").status_code == 204
    assert client.get(f"/api/v1/admin/users/{staff_id}").status_code == 404

    audits = db_session.query(UserAuditLog).filter(UserAuditLog.target_user_id == staff_id).all()
    assert {a.action for a in audits} == {"USER_CREATED", "USER_UPDATED", "USER_SOFT_DELETED"}


def test_admin_assign_role_takes_effect_immediately_on_live_session(
    client: TestClient,
    admin_user: User,
    db_session: Session,
) -> None:
    """UC-005: Role update reflects immediately in GET /auth/verify without re-login."""
    _login(client, admin_user.email, "AdminPass123")
    staff_resp = client.post(
        "/api/v1/admin/users",
        json={
            "email": "kitchen.q1@hotpot.vn",
            "password": "KitchenPass123",
            "full_name": "Kitchen Staff",
            "role_name": "KITCHEN_KDS",
            "branch_id": "branch-q1",
        },
    )
    assert staff_resp.status_code == 201
    staff_id = staff_resp.json()["user_id"]

    # Staff logs in and captures access cookie
    _login(client, "kitchen.q1@hotpot.vn", "KitchenPass123")
    staff_cookie = client.cookies.get("access_token")
    assert staff_cookie is not None
    assert client.get("/api/v1/auth/verify").json()["permissions_bitmask"] == 17

    # Admin promotes staff to MANAGER (13417)
    _login(client, admin_user.email, "AdminPass123")
    assign = client.post(
        f"/api/v1/admin/users/{staff_id}/role",
        json={"role_name": "MANAGER", "reason": "Promoted"},
    )
    assert assign.status_code == 200
    assert assign.json()["permissions_bitmask"] == 13417

    # Staff's existing cookie immediately reflects live DB 13417 bitmask!
    client.cookies.clear()
    client.cookies.set("access_token", staff_cookie)
    verify = client.get("/api/v1/auth/verify")
    assert verify.status_code == 200
    assert verify.json()["role_name"] == "MANAGER"
    assert verify.json()["permissions_bitmask"] == 13417

    assert (
        db_session.query(UserAuditLog).filter(UserAuditLog.action == "ROLE_ASSIGNED").count() >= 1
    )


def test_admin_roles_and_session_management(
    client: TestClient,
    admin_user: User,
    registered_user: User,
) -> None:
    """Verify role CRUD (including 409 when role has assigned users) and session revocation."""
    _login(client, admin_user.email, "AdminPass123")

    create_role = client.post(
        "/api/v1/admin/roles",
        json={"role_name": "SHIFT_LEAD", "role_bitmask": 73, "description": "Lead"},
    )
    assert create_role.status_code == 201

    dup_role = client.post(
        "/api/v1/admin/roles",
        json={"role_name": "SHIFT_LEAD", "role_bitmask": 73},
    )
    assert dup_role.status_code == 409

    patched = client.patch(
        "/api/v1/admin/roles/SHIFT_LEAD",
        json={"role_bitmask": 1097, "description": "Lead + Report"},
    )
    assert patched.status_code == 200
    assert patched.json()["role_bitmask"] == 1097

    # IT_ADMIN cannot revoke its own USER_WRITE or USER_READ bit via PATCH /roles/IT_ADMIN
    protected_admin = client.patch(
        "/api/v1/admin/roles/IT_ADMIN",
        json={"role_bitmask": 773},
    )
    assert protected_admin.status_code == 409

    assert client.delete("/api/v1/admin/roles/SHIFT_LEAD").status_code == 204
    # CUSTOMER is assigned to registered_user -> must return 409 Conflict
    assert client.delete("/api/v1/admin/roles/CUSTOMER").status_code == 409

    sessions_resp = client.get(f"/api/v1/admin/users/{admin_user.id}/sessions")
    assert sessions_resp.status_code == 200
    sessions = sessions_resp.json()
    assert len(sessions) >= 1
    assert client.delete(f"/api/v1/admin/sessions/{sessions[0]['session_id']}").status_code == 204
