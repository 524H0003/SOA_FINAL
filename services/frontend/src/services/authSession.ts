/**
 * Shared helpers for the frontend authentication session.
 *
 * The backend authenticates with HTTP-only cookies and returns `UserResponse`
 * payloads. The browser keeps a small local projection for RBAC rendering and
 * session expiry; it never stores access or refresh tokens.
 */

import type {
  AccountStatus,
  UserAccount,
  UserRole,
} from "@/src/types/restaurant";

/** Local storage key for the signed-in user projection. */
export const USER_STORAGE_KEY = "soa_hotpot_active_user_v1";

/** Local storage key for the client-side session expiry timestamp. */
export const SESSION_EXPIRES_KEY = "soa_hotpot_session_expires_v1";

/** Session Time-To-Live in milliseconds: 8 hours (standard operational shift). */
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

/** Backend `UserResponse` payload returned by auth and admin endpoints. */
export interface AuthUserResponse {
  /** Backend user identifier. */
  readonly user_id: string;
  /** Login email. */
  readonly email: string;
  /** Optional phone number. */
  readonly phone?: string | null;
  /** Optional display name. */
  readonly name?: string | null;
  /** Optional ISO date of birth. */
  readonly date_of_birth?: string | null;
  /** Backend role name. */
  readonly role_name: string;
  /** Backend account status. */
  readonly status: string;
  /** Combined permission bitmask. */
  readonly permissions_bitmask: number;
}

/** Anonymous customer identity used when no staff session is active. */
export const GUEST_USER: UserAccount = {
  id: "CUSTOMER",
  email: "",
  phone: "",
  fullName: "Khách dùng bữa",
  role: "CUSTOMER",
  bitmask: 0,
  status: "ACTIVE",
};

/** Maps a backend role name to the frontend role union. */
export function mapApiRoleToUserRole(role: string): UserRole {
  switch (role) {
    case "CASHIER":
      return "CASHIER";
    case "ORDER_MANAGER":
      return "KITCHEN";
    case "MANAGER":
      return "MANAGER";
    case "MARKETING":
      return "MARKETING";
    case "IT_ADMIN":
      return "ADMIN";
    default:
      return "CUSTOMER";
  }
}

/** Maps a backend account status to the frontend account status union. */
export function mapApiStatusToAccountStatus(status: string): AccountStatus {
  return status.toLowerCase() === "active" ? "ACTIVE" : "LOCKED";
}

/** Converts a backend user payload into the frontend user projection. */
export function mapApiUserToUserAccount(user: AuthUserResponse): UserAccount {
  return {
    id: user.user_id,
    email: user.email,
    phone: user.phone ?? "",
    fullName: user.name?.trim() || user.email,
    role: mapApiRoleToUserRole(user.role_name),
    bitmask: user.permissions_bitmask,
    status: mapApiStatusToAccountStatus(user.status),
  };
}

/** Reads the active user projection from local storage. */
export function getStoredUser(): UserAccount | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  const expires = window.localStorage.getItem(SESSION_EXPIRES_KEY);
  if (!raw || !expires || Date.now() >= Number(expires)) {
    return null;
  }
  try {
    return JSON.parse(raw) as UserAccount;
  } catch {
    return null;
  }
}

/** Persists the active user projection and refreshes its expiry. */
export function storeUser(user: UserAccount): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  window.localStorage.setItem(
    SESSION_EXPIRES_KEY,
    String(Date.now() + SESSION_TTL_MS),
  );
}

/** Removes the active user projection and expiry. */
export function clearStoredUser(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.localStorage.removeItem(SESSION_EXPIRES_KEY);
}

/** Checks whether a non-expired local staff session exists. */
export function hasActiveSession(): boolean {
  return getStoredUser() !== null;
}
