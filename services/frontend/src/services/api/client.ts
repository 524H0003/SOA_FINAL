/**
 * Base API Client with interceptors, authentication, and WebSocket support.
 * Uses fetch API with typed responses.
 */

// Token storage keys
const ACCESS_TOKEN_KEY = "soa_access_token";
const REFRESH_TOKEN_KEY = "soa_refresh_token";
const TOKEN_EXPIRY_KEY = "soa_token_expiry";

/** Generic API error response */
export interface ApiError {
  readonly status: number;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

/** Result wrapper for API calls */
export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: ApiError };

/** Request options extending fetch RequestInit */
export interface RequestOptions extends RequestInit {
  /** Query parameters to append to URL */
  readonly params?: Record<
    string,
    string | number | boolean | undefined | null
  >;
  /** Skip auth header for this request */
  readonly skipAuth?: boolean;
  /** Custom error message prefix */
  readonly errorPrefix?: string;
}

/** WebSocket message types */
export type WebSocketMessageType =
  | "order_status"
  | "table_session"
  | "inventory_alert"
  | "service_call"
  | "kitchen_update";

/** WebSocket message structure */
export interface WebSocketMessage<T = unknown> {
  readonly type: WebSocketMessageType;
  readonly payload: T;
  readonly timestamp: string;
}

/** WebSocket event handlers */
export interface WebSocketHandlers {
  readonly onOrderStatusChange?: (data: unknown) => void;
  readonly onTableSessionChange?: (data: unknown) => void;
  readonly onInventoryAlert?: (data: unknown) => void;
  readonly onServiceCall?: (data: unknown) => void;
  readonly onKitchenUpdate?: (data: unknown) => void;
  readonly onOpen?: () => void;
  readonly onClose?: () => void;
  readonly onError?: (error: Event) => void;
}

/** Builds URL with query parameters */
function buildUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, unknown>,
): string {
  const url = new URL(path, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

/** Gets stored access token */
function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

/** Gets stored refresh token */
function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

/** Stores tokens */
function setTokens(
  accessToken: string,
  refreshToken: string,
  expiresIn: number,
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  window.localStorage.setItem(
    TOKEN_EXPIRY_KEY,
    String(Date.now() + expiresIn * 1000),
  );
}

/** Clears stored tokens */
function clearTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(TOKEN_EXPIRY_KEY);
}

/** Checks if token is expired or about to expire (within 30 seconds) */
function isTokenExpired(): boolean {
  if (typeof window === "undefined") return true;
  const expiry = window.localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (!expiry) return true;
  return Date.now() >= Number(expiry) - 30_000;
}

/** Base API Client Class */
export class ApiClient {
  private readonly baseUrl: string;
  private refreshPromise: Promise<string> | null = null;

  constructor(baseUrl: string = "") {
    this.baseUrl = baseUrl;
  }

  /** Core request method with interceptors */
  async request<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResult<T>> {
    const {
      params,
      skipAuth = false,
      errorPrefix = "API Error",
      ...fetchOptions
    } = options;

    const url = buildUrl(this.baseUrl, path, params);

    // Prepare headers
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...fetchOptions.headers,
    };

    // Add auth header if not skipped
    if (!skipAuth) {
      const token = getAccessToken();
      if (token) {
        (headers as Record<string, string>)["Authorization"] =
          `Bearer ${token}`;
      }
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers,
        credentials: "include", // Include cookies for session-based auth
      });

      // Handle 401 - try token refresh
      if (
        response.status === 401 &&
        !skipAuth &&
        !url.includes("/auth/refresh")
      ) {
        const newToken = await this.refreshAccessToken();
        if (newToken) {
          // Retry original request with new token
          (headers as Record<string, string>)["Authorization"] =
            `Bearer ${newToken}`;
          const retryResponse = await fetch(url, {
            ...fetchOptions,
            headers,
            credentials: "include",
          });
          return this.handleResponse<T>(retryResponse, errorPrefix);
        }
        // Refresh failed - clear tokens and redirect to login
        clearTokens();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return {
          ok: false,
          error: {
            status: 401,
            message: "Session expired. Please log in again.",
          },
        };
      }

      return this.handleResponse<T>(response, errorPrefix);
    } catch (error) {
      return {
        ok: false,
        error: {
          status: 0,
          message: `${errorPrefix}: ${error instanceof Error ? error.message : "Network error"}`,
        },
      };
    }
  }

  /** Handles response parsing and error formatting */
  private async handleResponse<T>(
    response: Response,
    errorPrefix: string,
  ): Promise<ApiResult<T>> {
    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");

    if (!response.ok) {
      let message = `${errorPrefix}: HTTP ${response.status}`;
      let details: Record<string, unknown> | undefined;

      if (isJson) {
        try {
          const errorData = await response.json();
          message = errorData.detail || errorData.message || message;
          details = errorData;
        } catch {
          // Ignore JSON parse errors
        }
      } else {
        try {
          message = await response.text();
        } catch {
          // Ignore text parse errors
        }
      }

      return {
        ok: false,
        error: { status: response.status, message, details },
      };
    }

    // Handle empty responses (204 No Content)
    if (response.status === 204) {
      return { ok: true, data: undefined as T };
    }

    if (isJson) {
      try {
        const data = await response.json();
        return { ok: true, data };
      } catch (error) {
        return {
          ok: false,
          error: {
            status: 500,
            message: `${errorPrefix}: Failed to parse JSON response`,
          },
        };
      }
    }

    // Handle non-JSON responses
    try {
      const text = await response.text();
      return { ok: true, data: text as T };
    } catch {
      return { ok: true, data: undefined as T };
    }
  }

  /**
   * Refreshes access token using refresh token Returns the new access token on
   * success, null on failure
   */
  private async refreshAccessToken(): Promise<string | null> {
    // Prevent multiple simultaneous refresh attempts
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      return null;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
          credentials: "include",
        });

        if (!response.ok) {
          return null;
        }

        const data = await response.json();
        if (data.access_token && data.refresh_token && data.expires_in) {
          setTokens(data.access_token, data.refresh_token, data.expires_in);
          return data.access_token;
        }
        return null;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  // Convenience methods
  async get<T>(path: string, options?: RequestOptions): Promise<ApiResult<T>> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  async post<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(
    path: string,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  /** Creates a WebSocket connection to the backend */
  createWebSocket(path: string, handlers: WebSocketHandlers): WebSocket | null {
    if (typeof window === "undefined") return null;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}${path}`;

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        handlers.onOpen?.();
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleWebSocketMessage(message, handlers);
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = () => {
        handlers.onClose?.();
      };

      ws.onerror = (error) => {
        handlers.onError?.(error);
      };

      return ws;
    } catch {
      return null;
    }
  }

  /** Routes WebSocket messages to appropriate handlers */
  private handleWebSocketMessage(
    message: WebSocketMessage,
    handlers: WebSocketHandlers,
  ): void {
    switch (message.type) {
      case "order_status":
        handlers.onOrderStatusChange?.(message.payload);
        break;
      case "table_session":
        handlers.onTableSessionChange?.(message.payload);
        break;
      case "inventory_alert":
        handlers.onInventoryAlert?.(message.payload);
        break;
      case "service_call":
        handlers.onServiceCall?.(message.payload);
        break;
      case "kitchen_update":
        handlers.onKitchenUpdate?.(message.payload);
        break;
    }
  }

  /** Static method to set tokens (for login) */
  static setTokens(
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ): void {
    setTokens(accessToken, refreshToken, expiresIn);
  }

  /** Static method to clear tokens (for logout) */
  static clearTokens(): void {
    clearTokens();
  }

  /** Static method to check if authenticated */
  static isAuthenticated(): boolean {
    const token = getAccessToken();
    return !!token && !isTokenExpired();
  }

  /** Static method to get current access token */
  static getAccessToken(): string | null {
    return getAccessToken();
  }

  /** Instance method to set tokens (delegates to static) */
  setTokens(
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ): void {
    ApiClient.setTokens(accessToken, refreshToken, expiresIn);
  }

  /** Instance method to clear tokens (delegates to static) */
  clearTokens(): void {
    ApiClient.clearTokens();
  }

  /** Instance method to check if authenticated (delegates to static) */
  isAuthenticated(): boolean {
    return ApiClient.isAuthenticated();
  }

  /** Instance method to get current access token (delegates to static) */
  getAccessToken(): string | null {
    return ApiClient.getAccessToken();
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
