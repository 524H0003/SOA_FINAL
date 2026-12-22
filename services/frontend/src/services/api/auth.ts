/**
 * Authentication and Admin RBAC API module aligned with Phase 1
 * `user-auth-service` HttpOnly cookie and 16-bit RBAC endpoints.
 */

import { apiClient, type ApiResult } from "./client";

/** Login credentials sent to POST /api/v1/auth/login. */
export interface LoginRequest {
  /** Account email address. */
  readonly email: string;
  /** Account plaintext password verified server-side. */
  readonly password: string;
}

/** Public session status returned by GET /api/v1/auth/session-status. */
export interface SessionStatusResponse {
  /** Whether an active HttpOnly session exists. */
  readonly authenticated: boolean;
  /** Authenticated user UUID when available. */
  readonly user_id?: string | null;
  /** Authenticated user email when available. */
  readonly email?: string | null;
  /** Authenticated user display name when available. */
  readonly full_name?: string | null;
  /** Authenticated user phone when available. */
  readonly phone?: string | null;
  /** Canonical backend role name. */
  readonly role_name?: string | null;
  /** Live 16-bit RBAC permission bitmask. */
  readonly permissions_bitmask: number;
  /** Assigned branch UUID or null. */
  readonly branch_id?: string | null;
}

/** Live verified claims returned by GET /api/v1/auth/verify. */
export interface VerifiedSessionClaims {
  /** User UUID. */
  readonly sub: string;
  /** User email. */
  readonly email: string;
  /** Canonical backend role name e.g. WAITER_CASHIER, IT_ADMIN. */
  readonly role_name: string;
  /** Live 16-bit RBAC permission bitmask. */
  readonly permissions_bitmask: number;
  /** Assigned branch UUID or null for chain-wide roles. */
  readonly branch_id: string | null;
  /** Active session UUID. */
  readonly session_id?: string | null;
}

/** User profile returned by user-auth-service endpoints. */
export interface ApiUserProfile {
  /** User UUID returned by single-user endpoints (UserResponse). */
  readonly id?: string;
  /** User UUID returned by admin list endpoints (UserListResponse). */
  readonly user_id?: string;
  /** User email address. */
  readonly email: string;
  /** User full display name. */
  readonly full_name: string;
  /** Contact phone number. */
  readonly phone?: string | null;
  /** Canonical role name. */
  readonly role_name: string;
  /** 16-bit RBAC bitmask. */
  readonly permissions_bitmask: number;
  /** Assigned branch UUID or null. */
  readonly branch_id?: string | null;
  /** Whether account is active (false when locked). */
  readonly is_active: boolean;
}

/** Request payload for IT Admin staff creation (POST /api/v1/admin/users). */
export interface AdminCreateUserRequest {
  /** Staff email address. */
  readonly email: string;
  /** Initial password. */
  readonly password: string;
  /** Staff full name. */
  readonly full_name: string;
  /** Contact phone number. */
  readonly phone?: string;
  /** Canonical role name. */
  readonly role_name: string;
  /** Optional branch assignment. */
  readonly branch_id?: string | null;
}

/**
 * Request payload for updating staff profile, branch, or active/suspended
 * status.
 */
export interface AdminUpdateUserRequest {
  /** Updated full display name. */
  readonly full_name?: string;
  /** Contact phone number. */
  readonly phone?: string;
  /** Date of birth (YYYY-MM-DD). */
  readonly date_of_birth?: string;
  /** Optional branch assignment. */
  readonly branch_id?: string | null;
  /** Account status enum (`active` or `suspended`). */
  readonly status?: "active" | "suspended";
  /** Optional new password for admin password reset. */
  readonly password?: string;
  /** Audit trail reason. */
  readonly reason?: string;
}

/** Request payload for assigning a role via POST /api/v1/admin/users/{id}/role. */
export interface AdminAssignRoleRequest {
  /** Canonical backend role name. */
  readonly role_name: string;
  /** Optional audit reason. */
  readonly reason?: string;
}

/** Request payload for updating a role's 16-bit permission bitmask. */
export interface AdminUpdateRoleRequest {
  /** Updated 16-bit permission bitmask (0..65535). */
  readonly role_bitmask: number;
  /** Optional role description. */
  readonly description?: string;
}

/** Role definition returned by /api/v1/admin/roles endpoints. */
export interface ApiRoleResponse {
  /** Canonical backend role name. */
  readonly role_name: string;
  /** 16-bit RBAC permission bitmask. */
  readonly role_bitmask: number;
  /** Role description. */
  readonly description?: string | null;
}

/** Permission metadata item returned by GET /api/v1/admin/permissions. */
export interface ApiPermissionEntry {
  /** Bit index (0..11). */
  readonly bit: number;
  /** Numeric flag value (1 << bit). */
  readonly value: number;
  /** Machine code e.g. PAYMENT_MAN. */
  readonly code: string;
  /** Scope description. */
  readonly scope: string;
}

/** Authentication API using HttpOnly session cookies. */
export const authApi = {
  /** Authenticates user and sets HttpOnly access/refresh cookies. */
  async login(credentials: LoginRequest): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.post<ApiUserProfile>("/api/v1/auth/login", credentials, {
      skipAuthRefresh: true,
      errorPrefix: "Login failed",
    });
  },

  /** Reads public session status without triggering 401 probes for guests. */
  async sessionStatus(): Promise<ApiResult<SessionStatusResponse>> {
    return apiClient.get<SessionStatusResponse>("/api/v1/auth/session-status", {
      skipAuthRefresh: true,
      errorPrefix: "Session status failed",
    });
  },

  /** Verifies active HttpOnly cookie session and returns live 16-bit claims. */
  async verifySession(): Promise<ApiResult<VerifiedSessionClaims>> {
    return apiClient.get<VerifiedSessionClaims>("/api/v1/auth/verify", {
      errorPrefix: "Session verification failed",
    });
  },

  /** Revokes current session and clears HttpOnly cookies. */
  async logout(): Promise<ApiResult<void>> {
    return apiClient.postVoid("/api/v1/auth/logout", undefined, {
      skipAuthRefresh: true,
      errorPrefix: "Logout failed",
    });
  },

  /** Fetches the authenticated user's profile (GET /api/v1/users/me). */
  async getMe(): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.get<ApiUserProfile>("/api/v1/users/me", {
      errorPrefix: "Failed to get profile",
    });
  },

  /** Updates the authenticated user's profile (PUT /api/v1/users/me). */
  async updateProfile(data: {
    readonly full_name?: string;
    readonly phone?: string;
  }): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.put<ApiUserProfile>("/api/v1/users/me", data, {
      errorPrefix: "Failed to update profile",
    });
  },
};

/** IT Admin user and 16-bit RBAC management API. */
export const adminApi = {
  /** Lists staff and customer accounts (GET /api/v1/admin/users). */
  async listUsers(): Promise<ApiResult<readonly ApiUserProfile[]>> {
    return apiClient.get<readonly ApiUserProfile[]>("/api/v1/admin/users", {
      errorPrefix: "Failed to list users",
    });
  },

  /** Creates a new staff account (POST /api/v1/admin/users). */
  async createUser(
    data: AdminCreateUserRequest,
  ): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.post<ApiUserProfile>("/api/v1/admin/users", data, {
      errorPrefix: "Failed to create user",
    });
  },

  /** Updates user profile, branch, or active/suspended status. */
  async updateUser(
    userId: string,
    data: AdminUpdateUserRequest,
  ): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.patch<ApiUserProfile>(
      `/api/v1/admin/users/${userId}`,
      data,
      { errorPrefix: "Failed to update user" },
    );
  },

  /**
   * Assigns a canonical RBAC role to a user (POST
   * /api/v1/admin/users/{id}/role).
   */
  async assignUserRole(
    userId: string,
    data: AdminAssignRoleRequest,
  ): Promise<ApiResult<ApiUserProfile>> {
    return apiClient.post<ApiUserProfile>(
      `/api/v1/admin/users/${userId}/role`,
      data,
      { errorPrefix: "Failed to assign role" },
    );
  },

  /** Updates a role's 16-bit bitmask (PATCH /api/v1/admin/roles/{roleName}). */
  async updateRole(
    roleName: string,
    data: AdminUpdateRoleRequest,
  ): Promise<ApiResult<ApiRoleResponse>> {
    return apiClient.patch<ApiRoleResponse>(
      `/api/v1/admin/roles/${encodeURIComponent(roleName)}`,
      data,
      { errorPrefix: "Failed to update role permissions" },
    );
  },

  /** Soft-deletes a user account. */
  async deleteUser(userId: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/admin/users/${userId}`, {
      errorPrefix: "Failed to delete user",
    });
  },

  /** Lists the 16-bit permission catalog. */
  async listPermissions(): Promise<ApiResult<readonly ApiPermissionEntry[]>> {
    return apiClient.get<readonly ApiPermissionEntry[]>(
      "/api/v1/admin/permissions/catalog",
      { errorPrefix: "Failed to list permissions" },
    );
  },
};
