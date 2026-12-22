/** Authentication service backed by user-auth-service HttpOnly cookies. */

import type { UserAccount } from "@/src/types/restaurant";
import { backendRoleToFrontend } from "@/src/utils/formatters";
import { authApi } from "../api/auth";
import type { OperationResult } from "./types";
import { convertApiUserToAccount } from "./utils";

/** Handles login, session verification, and logout. */
export class AuthService {
  /** Authenticates user via HttpOnly cookie POST /api/v1/auth/login. */
  public async login(
    email: string,
    password: string,
  ): Promise<OperationResult<UserAccount>> {
    const res = await authApi.login({ email: email.trim(), password });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    const account = convertApiUserToAccount(res.data);
    return {
      ok: true,
      message: `Đăng nhập thành công (${account.fullName}).`,
      data: account,
    };
  }

  /** Reads public session status via GET /api/v1/auth/session-status. */
  public async verifyCurrentSession(): Promise<UserAccount | null> {
    const statusRes = await authApi.sessionStatus();
    if (!statusRes.ok || !statusRes.data.authenticated) {
      return null;
    }
    const status = statusRes.data;
    return {
      id: status.user_id ?? "USR-SESSION",
      email: status.email ?? "",
      phone: status.phone ?? "",
      fullName: status.full_name ?? status.email?.split("@")[0] ?? "Nhân viên",
      role: backendRoleToFrontend(status.role_name),
      bitmask: status.permissions_bitmask,
      status: "ACTIVE",
      branchId: status.branch_id,
    };
  }

  /** Logs out current user and clears HttpOnly auth cookies server-side. */
  public async logout(): Promise<void> {
    await authApi.logout();
  }
}
