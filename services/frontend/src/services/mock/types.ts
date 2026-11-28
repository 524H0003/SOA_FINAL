import type {
  ActivityEvent,
  CartItem,
  DiningTable,
  Ingredient,
  KitchenStation,
  RestaurantState,
  TableSession,
  UserRole,
} from "@/src/types/restaurant";

/** Parameters required to submit one hotpot order round. */
export interface PlaceOrderParams {
  /** Target dining table id. */
  readonly tableId: string;
  /** Cart lines included in this round. */
  readonly items: readonly CartItem[];
  /** Applied promotional voucher code if any, otherwise null. */
  readonly voucherCode: string | null;
  /** True when paid immediately via online QR gateway. */
  readonly payOnlineNow: boolean;
}

/** Input payload for creating or updating a menu item. */
export interface UpsertMenuItemPayload {
  /** Optional existing menu item id when updating. */
  readonly id?: string;
  /** Display name of the dish. */
  readonly name: string;
  /** Menu category label. */
  readonly category: string;
  /** Kitchen preparation station. */
  readonly station: KitchenStation;
  /** Base selling price in VND. */
  readonly price: number;
  /** Short appetizing description. */
  readonly description: string;
  /** Optional dish photo URL or uploaded data URI. */
  readonly imageUrl?: string;
  /** Optional merchandising badge (HOT, NEW, BEST_SELLER). */
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
}

/** Input payload for adding a new inventory ingredient. */
export interface AddIngredientPayload {
  /** Ingredient name. */
  readonly name: string;
  /** Operational food group category. */
  readonly category?: string;
  /** Owning warehouse id. */
  readonly warehouseId: string;
  /** Unit of measurement. */
  readonly unit: string;
  /** Initial physical stock count. */
  readonly physical: number;
  /** Low-stock alert threshold. */
  readonly minThreshold: number;
  /** Optional primary supplier expiry date (YYYY-MM-DD). */
  readonly primaryExpiryDate?: string;
  /** Optional standard shelf-life hours after opening package. */
  readonly openedShelfLifeHours?: number;
}

/** Input payload for registering a signed food & beverage supplier. */
export interface AddSupplierPayload {
  /** Registered supplier company name. */
  readonly name: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Supplied product group description. */
  readonly category: string;
  /** Signed framework contract reference code. */
  readonly contractCode: string;
}

/** Single requested ingredient line when creating a supplier purchase order. */
export interface CreatePurchaseOrderLineInput {
  /** Target branch ingredient identifier. */
  readonly ingredientId: string;
  /** Ordered quantity requested from supplier. */
  readonly orderedQty: number;
  /** Negotiated unit cost in VND. */
  readonly unitCost: number;
}

/** Input payload for creating a new supplier purchase order. */
export interface CreatePurchaseOrderPayload {
  /** Destination branch identifier. */
  readonly branchId: string;
  /** Signed supplier identifier. */
  readonly supplierId: string;
  /** Order date in YYYY-MM-DD format. */
  readonly orderDate: string;
  /** Expected delivery date in YYYY-MM-DD format. */
  readonly expectedDate: string;
  /** Optional procurement or delivery note. */
  readonly note: string;
  /** Ingredient lines requested from supplier. */
  readonly lines: readonly CreatePurchaseOrderLineInput[];
}

/** Input payload for creating or updating a promotional voucher. */
export interface CreateVoucherPayload {
  /** Original code when editing an existing voucher. */
  readonly originalCode?: string;
  /** Uppercase voucher code. */
  readonly code: string;
  /** Promotional campaign title. */
  readonly campaignName: string;
  /** Discount calculation method. */
  readonly discountType: "PERCENT" | "FIXED";
  /** Percentage or fixed VND discount amount. */
  readonly discountValue: number;
  /** Optional maximum VND cap when discountType is PERCENT. */
  readonly maxDiscountAmount?: number | null;
  /** Minimum qualifying subtotal in VND. */
  readonly minOrderAmount: number;
  /** Maximum redemption count allowed. */
  readonly usageLimit: number;
  /** Optional start date in YYYY-MM-DD format. */
  readonly validFrom?: string;
  /** Expiration date in YYYY-MM-DD format. */
  readonly validUntil: string;
  /** Optional branch scope id; null means chain-wide. */
  readonly branchId?: string | null;
  /** True when visible in public quick-pick lists. */
  readonly isPublic?: boolean;
}

/** Input payload for creating a new system user account. */
export interface CreateUserPayload {
  /** User full display name. */
  readonly fullName: string;
  /** Account login email. */
  readonly email: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Assigned business role. */
  readonly role: UserRole;
  /** 8-bit RBAC permission mask. */
  readonly bitmask: number;
}

/** Evaluated voucher calculation result returned by evaluateVoucher. */
export interface VoucherEvalResult {
  /** True when code is empty or valid for order subtotal. */
  readonly ok: boolean;
  /** Vietnamese validation or confirmation message. */
  readonly message: string;
  /** Canonical uppercase voucher code applied, or null. */
  readonly appliedCode: string | null;
  /** Computed discount value in VND. */
  readonly discountAmount: number;
}

/** Resolved active dining table and session matched by opaque QR token. */
export interface ResolvedQrSession {
  /** Dining table owning the active session. */
  readonly table: DiningTable;
  /** Valid active session record. */
  readonly session: TableSession;
}

/** Computes available stock: physical minus active hold and daily consumed. */
export function computeAvailableStock(ing: Ingredient): number {
  const val = ing.physical - ing.hold - ing.consumedToday;
  return Math.max(0, Number(val.toFixed(3)));
}

/** Runtime context passed from MockRestaurantService to modular domain handlers. */
export interface ServiceContext {
  /** Returns current restaurant state. */
  getState(): RestaurantState;
  /** Persists updated restaurant state. */
  saveState(state: RestaurantState): void;
  /** Prepends an activity log entry. */
  prependActivity(
    existing: readonly ActivityEvent[],
    source: string,
    message: string,
  ): readonly ActivityEvent[];
}
