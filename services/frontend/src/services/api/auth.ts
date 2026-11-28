/**
 * Authentication and administration API module.
 *
 * The backend uses HTTP-only cookies for authentication and returns
 * `UserResponse` payloads instead of JSON access tokens.
 */

import {
  clearStoredUser,
  hasActiveSession,
  type AuthUserResponse,
} from "../authSession";
import { apiClient, type ApiResult } from "./client";

export type { AuthUserResponse } from "../authSession";

/** Login request payload aligned with backend `LoginRequest`. */
export interface LoginRequest {
  /** Registered email address. */
  readonly email?: string;
  /** Registered phone number. */
  readonly phone?: string;
  /** Account password. */
  readonly password: string;
}

/** Registration request payload aligned with backend `CreateUserRequest`. */
export interface RegisterRequest {
  /** Registered email address. */
  readonly email: string;
  /** Account password. */
  readonly password: string;
  /** Optional display name. */
  readonly name?: string;
  /** Optional phone number. */
  readonly phone?: string;
}

/** Compact user payload returned by the admin list endpoint. */
export interface AdminUserSummary {
  /** Backend user identifier. */
  readonly user_id: string;
  /** Login email. */
  readonly email: string;
  /** Optional display name. */
  readonly name?: string | null;
  /** Backend role name. */
  readonly role_name: string;
  /** Backend account status. */
  readonly status: string;
  /** ISO creation timestamp. */
  readonly created_at?: string;
}

/** Backend role payload. */
export interface RoleResponse {
  /** Backend role name. */
  readonly role_name: string;
  /** Combined permission bitmask. */
  readonly role_bitmask: number;
  /** Optional role description. */
  readonly description?: string | null;
}

/** Auth API. */
export const authApi = {
  /** Signs in with backend cookie-based authentication. */
  async login(
    credentials: LoginRequest,
  ): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.post<AuthUserResponse>(
      "/api/v1/auth/login",
      credentials,
      {
        skipAuth: true,
        errorPrefix: "Login failed",
      },
    );
  },

  /** Registers a new user account. */
  async register(data: RegisterRequest): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.post<AuthUserResponse>("/api/v1/auth/register", data, {
      skipAuth: true,
      errorPrefix: "Registration failed",
    });
  },

  /** Rotates the backend refresh cookie and returns the current user. */
  async refreshToken(): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.post<AuthUserResponse>(
      "/api/v1/auth/refresh",
      undefined,
      {
        skipAuth: true,
        errorPrefix: "Refresh failed",
      },
    );
  },

  /** Revokes the backend session and clears the local user projection. */
  async logout(): Promise<ApiResult<void>> {
    const result = await apiClient.post<void>(
      "/api/v1/auth/logout",
      undefined,
      {
        errorPrefix: "Logout failed",
      },
    );
    clearStoredUser();
    return result;
  },

  /** Reads the current authenticated user from the backend. */
  async getMe(): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.get<AuthUserResponse>("/api/v1/auth/me", {
      errorPrefix: "Failed to get user profile",
    });
  },

  /** Checks whether a non-expired local staff session exists. */
  isAuthenticated(): boolean {
    return hasActiveSession();
  },
};

/** Admin user and role management API. */
export const adminApi = {
  /** Lists users using backend skip/limit pagination. */
  async listUsers(params?: {
    skip?: number;
    limit?: number;
    role_name?: string;
    status?: string;
  }): Promise<ApiResult<AdminUserSummary[]>> {
    return apiClient.get<AdminUserSummary[]>("/api/v1/admin/users", {
      params,
      errorPrefix: "Failed to list users",
    });
  },

  /** Gets one user by id. */
  async getUser(userId: string): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.get<AuthUserResponse>(`/api/v1/admin/users/${userId}`, {
      errorPrefix: "Failed to get user",
    });
  },

  /** Assigns a backend role name to a user. */
  async assignRole(
    userId: string,
    roleName: string,
  ): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.put<AuthUserResponse>(
      `/api/v1/admin/users/${userId}/role`,
      { role_name: roleName },
      { errorPrefix: "Failed to assign role" },
    );
  },

  /** Updates a user's backend account status. */
  async updateStatus(
    userId: string,
    userStatus: string,
  ): Promise<ApiResult<AuthUserResponse>> {
    return apiClient.put<AuthUserResponse>(
      `/api/v1/admin/users/${userId}/status`,
      { user_status: userStatus },
      { errorPrefix: "Failed to update user status" },
    );
  },

  /** Soft-deletes a user. */
  async deleteUser(userId: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/admin/users/${userId}`, {
      errorPrefix: "Failed to delete user",
    });
  },

  /** Lists backend roles. */
  async listRoles(): Promise<ApiResult<RoleResponse[]>> {
    return apiClient.get<RoleResponse[]>("/api/v1/admin/roles", {
      errorPrefix: "Failed to list roles",
    });
  },

  /** Creates a backend role. */
  async createRole(data: {
    role_name: string;
    role_bitmask: number;
    description?: string;
  }): Promise<ApiResult<RoleResponse>> {
    return apiClient.post<RoleResponse>("/api/v1/admin/roles", data, {
      errorPrefix: "Failed to create role",
    });
  },

  /** Updates a backend role bitmask by role name. */
  async updateRole(
    roleName: string,
    data: { role_bitmask: number },
  ): Promise<ApiResult<RoleResponse>> {
    return apiClient.put<RoleResponse>(`/api/v1/admin/roles/${roleName}`, data, {
      errorPrefix: "Failed to update role",
    });
  },

  /** Deletes a backend role by role name. */
  async deleteRole(roleName: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/admin/roles/${roleName}`, {
      errorPrefix: "Failed to delete role",
    });
  },
};
