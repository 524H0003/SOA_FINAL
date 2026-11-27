/**
 * Authentication API module. Provides typed methods for user authentication
 * operations.
 */

import { apiClient, type ApiResult } from "./client";

/** Login request payload */
export interface LoginRequest {
  readonly email: string;
  readonly password: string;
}

/** Register request payload */
export interface RegisterRequest {
  readonly email: string;
  readonly password: string;
  readonly full_name: string;
  readonly phone: string;
}

/** Token response */
export interface TokenResponse {
  readonly access_token: string;
  readonly refresh_token: string;
  readonly token_type: string;
  readonly expires_in: number;
}

/** Current user response */
export interface CurrentUserResponse {
  readonly id: string;
  readonly email: string;
  readonly full_name: string;
  readonly phone: string;
  readonly role: string;
  readonly status: string;
  readonly permissions: number;
}

/** Update profile request */
export interface UpdateProfileRequest {
  readonly full_name?: string;
  readonly phone?: string;
  readonly email?: string;
}

/** Auth API */
export const authApi = {
  /** User login - returns tokens and sets them in storage */
  async login(credentials: LoginRequest): Promise<ApiResult<TokenResponse>> {
    const result = await apiClient.post<TokenResponse>(
      "/api/v1/auth/login",
      credentials,
      {
        skipAuth: true,
        errorPrefix: "Login failed",
      },
    );

    if (result.ok) {
      apiClient.setTokens(
        result.data.access_token,
        result.data.refresh_token,
        result.data.expires_in,
      );
    }

    return result;
  },

  /** User registration */
  async register(data: RegisterRequest): Promise<ApiResult<TokenResponse>> {
    const result = await apiClient.post<TokenResponse>(
      "/api/v1/auth/register",
      data,
      {
        skipAuth: true,
        errorPrefix: "Registration failed",
      },
    );

    if (result.ok) {
      apiClient.setTokens(
        result.data.access_token,
        result.data.refresh_token,
        result.data.expires_in,
      );
    }

    return result;
  },

  /** Refresh access token */
  async refreshToken(): Promise<ApiResult<TokenResponse>> {
    // Note: The actual refresh is handled automatically by the client interceptor
    return {
      ok: false,
      error: {
        status: 400,
        message: "Use client interceptor for token refresh",
      },
    };
  },

  /** Logout - clears tokens */
  async logout(): Promise<ApiResult<void>> {
    const result = await apiClient.post<void>(
      "/api/v1/auth/logout",
      undefined,
      {
        errorPrefix: "Logout failed",
      },
    );

    if (result.ok) {
      apiClient.clearTokens();
    }

    return result;
  },

  /** Get current user profile */
  async getMe(): Promise<ApiResult<CurrentUserResponse>> {
    return apiClient.get<CurrentUserResponse>("/api/v1/auth/me", {
      errorPrefix: "Failed to get user profile",
    });
  },

  /** Update current user profile */
  async updateProfile(
    data: UpdateProfileRequest,
  ): Promise<ApiResult<CurrentUserResponse>> {
    return apiClient.put<CurrentUserResponse>("/api/v1/auth/me", data, {
      errorPrefix: "Failed to update profile",
    });
  },

  /** Check if user is authenticated */
  isAuthenticated(): boolean {
    return apiClient.isAuthenticated();
  },

  /** Get current access token */
  getAccessToken(): string | null {
    return apiClient.getAccessToken();
  },
};

/** Admin user management API */
export const adminApi = {
  /** List all users (admin only) */
  async listUsers(params?: {
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: CurrentUserResponse[]; total: number }>> {
    return apiClient.get<{ items: CurrentUserResponse[]; total: number }>(
      "/api/v1/admin/users",
      {
        params,
        errorPrefix: "Failed to list users",
      },
    );
  },

  /** Get user by ID (admin only) */
  async getUser(userId: string): Promise<ApiResult<CurrentUserResponse>> {
    return apiClient.get<CurrentUserResponse>(`/api/v1/admin/users/${userId}`, {
      errorPrefix: "Failed to get user",
    });
  },

  /** Update user (admin only) */
  async updateUser(
    userId: string,
    data: Partial<CurrentUserResponse>,
  ): Promise<ApiResult<CurrentUserResponse>> {
    return apiClient.put<CurrentUserResponse>(
      `/api/v1/admin/users/${userId}`,
      data,
      {
        errorPrefix: "Failed to update user",
      },
    );
  },

  /** Delete user (admin only) */
  async deleteUser(userId: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/admin/users/${userId}`, {
      errorPrefix: "Failed to delete user",
    });
  },

  /** Assign role to user (admin only) */
  async assignRole(userId: string, roleId: string): Promise<ApiResult<void>> {
    return apiClient.post<void>(
      `/api/v1/admin/users/${userId}/roles`,
      { role_id: roleId },
      {
        errorPrefix: "Failed to assign role",
      },
    );
  },

  /** Remove role from user (admin only) */
  async removeRole(userId: string, roleId: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(
      `/api/v1/admin/users/${userId}/roles/${roleId}`,
      {
        errorPrefix: "Failed to remove role",
      },
    );
  },

  /** List all roles (admin only) */
  async listRoles(): Promise<
    ApiResult<Array<{ id: string; name: string; description: string }>>
  > {
    return apiClient.get<
      Array<{ id: string; name: string; description: string }>
    >("/api/v1/admin/roles", {
      errorPrefix: "Failed to list roles",
    });
  },

  /** Create role (admin only) */
  async createRole(data: {
    name: string;
    description: string;
  }): Promise<ApiResult<{ id: string; name: string; description: string }>> {
    return apiClient.post<{ id: string; name: string; description: string }>(
      "/api/v1/admin/roles",
      data,
      {
        errorPrefix: "Failed to create role",
      },
    );
  },

  /** Update role (admin only) */
  async updateRole(
    roleId: string,
    data: { name: string; description: string },
  ): Promise<ApiResult<{ id: string; name: string; description: string }>> {
    return apiClient.put<{ id: string; name: string; description: string }>(
      `/api/v1/admin/roles/${roleId}`,
      data,
      {
        errorPrefix: "Failed to update role",
      },
    );
  },

  /** Delete role (admin only) */
  async deleteRole(roleId: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/admin/roles/${roleId}`, {
      errorPrefix: "Failed to delete role",
    });
  },
};
