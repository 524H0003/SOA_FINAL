/**
 * Real Restaurant Service - User Management. Methods for managing user accounts
 * and RBAC.
 */

import { adminApi } from "../api/auth";
import type {
  AccountStatus,
  OperationResult,
  UserAccount,
  UserRole,
} from "@/src/types/restaurant";
import type { CreateUserPayload } from "./types";

/** Returns a visible failure for capabilities the backend does not expose. */
function unsupported(capability: string): OperationResult<never> {
  return {
    ok: false,
    message: `Chức năng ${capability} chưa được triển khai trên máy chủ.`,
  };
}

/** Maps a frontend role to the backend role name. */
function toBackendRole(role: UserRole): string {
  switch (role) {
    case "KITCHEN":
      return "ORDER_MANAGER";
    case "ADMIN":
      return "IT_ADMIN";
    default:
      return role;
  }
}

/** Maps a frontend account status to the backend status value. */
function toBackendStatus(status: AccountStatus): string {
  return status === "ACTIVE" ? "active" : "suspended";
}

/** Provides UserService operations. */
export class UserService {
  /** Creates a new user account. */
  public async createUserAccount(
    _payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    return unsupported("tạo tài khoản người dùng");
  }

  /** Deletes a user account permanently after admin confirmation. */
  public async deleteUserAccount(
    userId: string,
    _actorUserId: string,
  ): Promise<OperationResult<null>> {
    try {
      const result = await adminApi.deleteUser(userId);
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to delete user",
        };
      }
      return { ok: true, message: "Đã xóa tài khoản người dùng." };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi xóa tài khoản: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Updates a user's backend role and active/locked status. */
  public async updateUserRbac(
    userId: string,
    role: UserRole,
    _bitmask: number,
    status: AccountStatus,
  ): Promise<OperationResult<null>> {
    try {
      const roleResult = await adminApi.assignRole(
        userId,
        toBackendRole(role),
      );
      if (!roleResult.ok) {
        return {
          ok: false,
          message: roleResult.error.message || "Failed to assign role",
        };
      }
      const statusResult = await adminApi.updateStatus(
        userId,
        toBackendStatus(status),
      );
      if (!statusResult.ok) {
        return {
          ok: false,
          message: statusResult.error.message || "Failed to update status",
        };
      }
      return { ok: true, message: "Đã cập nhật quyền người dùng." };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi cập nhật quyền: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
