/**
 * Base HTTP API Client using Fetch API with HttpOnly cookie authentication
 * (`credentials: "include"`), QR session token header support, idempotency
 * keys, and automatic cookie refresh on 401 responses.
 */

const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";

/** Structured API error returned when a backend call fails. */
export interface ApiError {
  /** HTTP status code (0 for network errors). */
  readonly status: number;
  /** Human-readable error summary extracted from backend detail envelope. */
  readonly message: string;
  /** Optional raw error object returned by the service. */
  readonly details?: Record<string, unknown>;
}

/** Discriminated result wrapper for every typed API request. */
export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: ApiError };

/** Request options extending Fetch RequestInit with query and header helpers. */
export interface RequestOptions extends RequestInit {
  /** Optional URL query parameters (null and undefined entries are skipped). */
  readonly params?: Record<
    string,
    string | number | boolean | undefined | null
  >;
  /** Skip automatic 401 refresh retry for auth login/logout endpoints. */
  readonly skipAuthRefresh?: boolean;
  /** Optional explicit QR token overriding stored X-Session-Token. */
  readonly qrToken?: string;
  /** Optional Idempotency-Key header for safe retries on checkout/payment. */
  readonly idempotencyKey?: string;
  /** Prefix prepended to fallback HTTP error messages. */
  readonly errorPrefix?: string;
}

/** Type guard verifying an unknown value is a non-null plain record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Builds an absolute or same-origin URL with appended query parameters. */
function buildUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  const origin =
    baseUrl.trim().length > 0
      ? baseUrl
      : typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "http://localhost";
  const url = new URL(path, origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    }
  }
  return baseUrl.trim().length > 0
    ? url.toString()
    : `${url.pathname}${url.search}`;
}

/** Reads the active diner QR token from this tab's session storage. */
function readStoredQrToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const token = window.sessionStorage.getItem(QR_TOKEN_STORAGE_KEY)?.trim();
  return token && token.length > 0 ? token : null;
}

/** Extracts a concise error message from FastAPI or shared error envelopes. */
function extractErrorMessage(
  payload: unknown,
  fallback: string,
): { readonly message: string; readonly details?: Record<string, unknown> } {
  if (!isRecord(payload)) {
    return { message: fallback };
  }
  const detail = payload.detail;
  if (typeof detail === "string" && detail.trim().length > 0) {
    return { message: detail, details: payload };
  }
  if (isRecord(detail) && typeof detail.message === "string") {
    return { message: detail.message, details: payload };
  }
  const errObj = payload.error;
  if (isRecord(errObj) && typeof errObj.message === "string") {
    return { message: errObj.message, details: payload };
  }
  if (
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return { message: payload.message, details: payload };
  }
  return { message: fallback, details: payload };
}

/** Reads parsed JSON payload from a Fetch Response. */
async function readJsonBody<T>(response: Response): Promise<T> {
  return response.json();
}

/**
 * Shared HTTP API client targeting Nginx reverse-proxied microservices using
 * HttpOnly session cookies and optional X-Session-Token QR headers.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private refreshPromise: Promise<boolean> | null = null;

  /** Creates a new ApiClient instance bound to an optional base URL. */
  constructor(baseUrl: string = "") {
    this.baseUrl = baseUrl;
  }

  /** Builds request headers including JSON, QR session, and Idempotency-Key. */
  private buildHeaders(options: RequestOptions): Headers {
    const headers = new Headers(options.headers);
    if (options.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const qrToken = options.qrToken ?? readStoredQrToken();
    if (qrToken && !headers.has("X-Session-Token")) {
      headers.set("X-Session-Token", qrToken);
    }
    if (options.idempotencyKey && !headers.has("Idempotency-Key")) {
      headers.set("Idempotency-Key", options.idempotencyKey);
    }
    return headers;
  }

  /** Attempts cookie-based session refresh via POST /api/v1/auth/refresh. */
  private async refreshSessionCookie(): Promise<boolean> {
    if (
      typeof window !== "undefined" &&
      (window.location.pathname === "/menu" ||
        window.location.pathname === "/") &&
      !window.sessionStorage.getItem("activeUser") &&
      !window.localStorage.getItem("accessToken")
    ) {
      return false;
    }
    if (this.refreshPromise !== null) {
      return this.refreshPromise;
    }
    const refreshUrl = buildUrl(this.baseUrl, "/api/v1/auth/refresh");
    this.refreshPromise = (async () => {
      try {
        const res = await fetch(refreshUrl, {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();
    return this.refreshPromise;
  }

  /** Executes fetch with cookie credentials and single 401 refresh retry. */
  private async executeFetch(
    path: string,
    options: RequestOptions,
  ): Promise<Response> {
    const {
      params,
      skipAuthRefresh = false,
      errorPrefix: _prefix,
      qrToken: _qr,
      idempotencyKey: _idem,
      ...fetchInit
    } = options;
    void _prefix;
    void _qr;
    void _idem;

    const url = buildUrl(this.baseUrl, path, params);
    const headers = this.buildHeaders(options);
    const response = await fetch(url, {
      ...fetchInit,
      headers,
      credentials: "include",
    });

    if (
      response.status === 401 &&
      !skipAuthRefresh &&
      !path.includes("/api/v1/auth/")
    ) {
      const refreshed = await this.refreshSessionCookie();
      if (refreshed) {
        return fetch(url, {
          ...fetchInit,
          headers,
          credentials: "include",
        });
      }
    }
    return response;
  }

  /** Parses error payload from an unsuccessful Fetch Response. */
  private async parseError(
    response: Response,
    errorPrefix: string,
  ): Promise<ApiError> {
    const fallback = `${errorPrefix}: HTTP ${response.status}`;
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      try {
        const raw: unknown = await response.json();
        const extracted = extractErrorMessage(raw, fallback);
        return {
          status: response.status,
          message: extracted.message,
          details: extracted.details,
        };
      } catch {
        return { status: response.status, message: fallback };
      }
    }
    try {
      const text = await response.text();
      return {
        status: response.status,
        message: text.trim().length > 0 ? text : fallback,
      };
    } catch {
      return { status: response.status, message: fallback };
    }
  }

  /** Sends a JSON-returning request and returns a typed ApiResult<T>. */
  async request<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResult<T>> {
    const errorPrefix = options.errorPrefix ?? "API Error";
    try {
      const response = await this.executeFetch(path, options);
      if (!response.ok) {
        return {
          ok: false,
          error: await this.parseError(response, errorPrefix),
        };
      }
      const data = await readJsonBody<T>(response);
      return { ok: true, data };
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

  /** Sends a request expecting an empty 204/200 response body. */
  async requestVoid(
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResult<void>> {
    const errorPrefix = options.errorPrefix ?? "API Error";
    try {
      const response = await this.executeFetch(path, options);
      if (!response.ok) {
        return {
          ok: false,
          error: await this.parseError(response, errorPrefix),
        };
      }
      return { ok: true, data: undefined };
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

  /** Issues a GET request returning typed JSON. */
  async get<T>(path: string, options?: RequestOptions): Promise<ApiResult<T>> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  /** Issues a POST request with an optional JSON body. */
  async post<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** Issues a POST request expecting no response payload. */
  async postVoid(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<void>> {
    return this.requestVoid(path, {
      ...options,
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** Issues a PATCH request with a JSON body. */
  async patch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** Issues a PUT request with a JSON body. */
  async put<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /** Issues a DELETE request expecting no response payload. */
  async delete(
    path: string,
    options?: RequestOptions,
  ): Promise<ApiResult<void>> {
    return this.requestVoid(path, { ...options, method: "DELETE" });
  }
}

/** Singleton API client instance used by all service modules. */
export const apiClient = new ApiClient();
