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

export class UserService {
  /** Creates a new user account. */
  public async createUserAccount(
    _payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    return unsupported("tạo tài khoản người dùng");
  }

  /** Updates a user's bitmask permissions and active/locked status. */
  public async updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
  ): Promise<OperationResult<null>> {
    try {
      const result = await adminApi.updateUser(userId, {
        role: role,
        permissions: bitmask,
        status: status,
      });
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to update user",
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
