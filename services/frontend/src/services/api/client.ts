/**
 * Base API Client with interceptors, authentication, and WebSocket support.
 * Uses fetch API with typed responses and backend HTTP-only auth cookies.
 */

import {
  clearStoredUser,
  hasActiveSession,
  mapApiUserToUserAccount,
  storeUser,
  type AuthUserResponse,
} from "../authSession";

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

/** Base API Client Class */
export class ApiClient {
  private readonly baseUrl: string;
  private refreshPromise: Promise<boolean> | null = null;

  /** Describes constructor. */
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

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers,
        credentials: "include", // Include cookies for session-based auth
      });

      // Handle 401 by rotating the backend refresh cookie once.
      if (
        response.status === 401 &&
        !skipAuth &&
        !url.includes("/auth/refresh")
      ) {
        const refreshed = await this.refreshSession();
        if (refreshed) {
          const retryResponse = await fetch(url, {
            ...fetchOptions,
            headers,
            credentials: "include",
          });
          return this.handleResponse<T>(retryResponse, errorPrefix);
        }
        clearStoredUser();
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

  /** Rotates the backend refresh cookie and refreshes the local projection. */
  private async refreshSession(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        if (!response.ok) {
          return false;
        }
        const data = (await response.json()) as AuthUserResponse;
        storeUser(mapApiUserToUserAccount(data));
        return true;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  // Convenience methods
  /** Handles get. */
  async get<T>(path: string, options?: RequestOptions): Promise<ApiResult<T>> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  /** Handles post. */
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

  /** Handles put. */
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

  /** Handles patch. */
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

  /** Handles delete. */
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

  /** Clears the local user projection when a session is rejected. */
  static clearSession(): void {
    clearStoredUser();
  }

  /** Checks whether a non-expired local staff session exists. */
  static isAuthenticated(): boolean {
    return hasActiveSession();
  }

  /** Clears the local user projection on this client instance. */
  clearSession(): void {
    ApiClient.clearSession();
  }

  /** Checks whether a non-expired local staff session exists. */
  isAuthenticated(): boolean {
    return ApiClient.isAuthenticated();
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
