/** Role identifier for system users and quick-demo switcher. */
export type UserRole =
  | "CUSTOMER"
  | "CASHIER"
  | "KITCHEN"
  | "MANAGER"
  | "MARKETING"
  | "ADMIN";

/** Kitchen preparation station mapped from dish category. */
export type KitchenStation = "HOT_POT" | "COLD_PREP" | "BAR";

/** Physical table status in a branch floor map. */
export type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

/** Order lifecycle status matching kitchen progression. */
export type OrderStatus =
  | "PENDING_KITCHEN"
  | "PREPARING"
  | "SERVED"
  | "COMPLETED"
  | "CANCELLED";

/** Payment status of a placed order. */
export type PaymentStatus = "UNPAID" | "PAID_ONLINE" | "PAID_CASH";

/** Active account status. */
export type AccountStatus = "ACTIVE" | "LOCKED";

/** UI theme mode supported by Tailwind CSS variables. */
export type ThemeMode = "light" | "dark";

/** Permission bitmask definitions aligned with backend RBAC specification. */
export interface PermissionBits {
  /** Bit 1: Read user profiles. */
  readonly USER_READ: number;
  /** Bit 2: Create, update, lock user accounts and assign permissions. */
  readonly USER_WRITE: number;
  /** Bit 4: Manage branches, categories, dishes, and availability. */
  readonly MENU_MANAGE: number;
  /** Bit 8: Create customer or cashier orders. */
  readonly ORDER_CREATE: number;
  /** Bit 16: Process orders in kitchen and manage table sessions. */
  readonly ORDER_PROCESS: number;
  /** Bit 32: Manage warehouses, ingredients, BOM, and stocktake. */
  readonly INVENTORY_MAN: number;
  /** Bit 64: Collect payments and confirm cash receipts. */
  readonly PAYMENT_MAN: number;
  /** Bit 128: Manage marketing campaigns and vouchers. */
  readonly PROMO_MANAGE: number;
}

/** Canonical 8-bit RBAC permission bit flags. */
export const PERMISSIONS: PermissionBits = {
  USER_READ: 1,
  USER_WRITE: 2,
  MENU_MANAGE: 4,
  ORDER_CREATE: 8,
  ORDER_PROCESS: 16,
  INVENTORY_MAN: 32,
  PAYMENT_MAN: 64,
  PROMO_MANAGE: 128,
};

/** Definition of one permission bit for UI rendering in RBAC sheet. */
export interface PermissionMeta {
  /** Numeric bit value (power of 2). */
  readonly bit: number;
  /** Machine code matching README documentation. */
  readonly code: string;
  /** Human-readable Vietnamese label. */
  readonly label: string;
  /** Short Vietnamese description of allowed operations. */
  readonly description: string;
}

/** Standardized result wrapper returned by service mutations. */
export interface OperationResult<T> {
  /** True when operation succeeded. */
  readonly ok: boolean;
  /** Concise Vietnamese feedback message. */
  readonly message: string;
  /** Optional returned payload on success. */
  readonly data?: T;
}
