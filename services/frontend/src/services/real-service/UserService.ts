/**
 * Real Restaurant Service - Staff User & 16-bit RBAC Operations backed by
 * Phase 1 `user-auth-service` `/api/v1/admin/users` endpoints.
 */

import { frontendRoleToBackend } from "@/src/utils/formatters";
import { adminApi } from "../api/auth";
import type {
  AccountStatus,
  CreateUserPayload,
  OperationResult,
  UserAccount,
  UserRole,
} from "./types";
import { convertApiUserToAccount } from "./utils";

/** Default initial password assigned when IT Admin creates a new staff member. */
const DEFAULT_STAFF_PASSWORD = "StaffPassword123!";

/** User account and 16-bit RBAC management service. */
export class UserService {
  /** Creates a new staff account (UC-004). */
  public async createUserAccount(
    payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    const res = await adminApi.createUser({
      email: payload.email.trim(),
      password: payload.password ?? DEFAULT_STAFF_PASSWORD,
      full_name: payload.fullName.trim(),
      phone: payload.phone.trim() || undefined,
      role_name: frontendRoleToBackend(payload.role),
      branch_id: payload.branchId ?? null,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo tài khoản nhân sự ${res.data.full_name}.`,
      data: convertApiUserToAccount(res.data),
    };
  }

  /** Updates user role, role 16-bit bitmask, and account status/password. */
  public async updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
    newPassword?: string,
  ): Promise<OperationResult<null>> {
    const backendRole = frontendRoleToBackend(role);
    const roleRes = await adminApi.assignUserRole(userId, {
      role_name: backendRole,
    });
    if (!roleRes.ok) {
      return { ok: false, message: roleRes.error.message };
    }
    if (role !== "CUSTOMER") {
      const bitmaskRes = await adminApi.updateRole(backendRole, {
        role_bitmask: bitmask,
      });
      if (!bitmaskRes.ok) {
        return { ok: false, message: bitmaskRes.error.message };
      }
    }
    const cleanPassword = newPassword?.trim();
    const statusRes = await adminApi.updateUser(userId, {
      status: status === "ACTIVE" ? "active" : "suspended",
      ...(cleanPassword ? { password: cleanPassword } : {}),
    });
    if (!statusRes.ok) {
      return { ok: false, message: statusRes.error.message };
    }
    return {
      ok: true,
      message: cleanPassword
        ? "Đã cập nhật phân quyền, trạng thái và đặt lại mật khẩu."
        : "Đã cập nhật phân quyền và trạng thái tài khoản.",
      data: null,
    };
  }
  /** Soft-deletes a staff account (UC-004). */
  public async deleteUserAccount(
    userId: string,
  ): Promise<OperationResult<null>> {
    const res = await adminApi.deleteUser(userId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã xóa tài khoản nhân sự.", data: null };
  }
}
