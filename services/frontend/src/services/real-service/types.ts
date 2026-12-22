/**
 * Real Restaurant Service - Types. All interfaces and types used by
 * RealRestaurantService and domain service adapters.
 */

import type {
  AccountStatus,
  BomItem,
  Branch,
  CartItem,
  CustomerReview,
  DiningTable,
  Ingredient,
  ItemModifier,
  KitchenStation,
  LabelTemplateConfig,
  MenuItem,
  OperationResult,
  OrderLine,
  OrderRecord,
  PrepTemplate,
  PurchaseOrder,
  RestaurantState,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  UserAccount,
  UserRole,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import type { ApiTipPool } from "../api/payment";
import type { ApiDailyMatrixRow, ApiRevenueCostMatrix } from "../api/promotion";

/** Parameters required to submit one hotpot order round. */
export interface PlaceOrderParams {
  /** Target dining table UUID. */
  readonly tableId: string;
  /** Cart lines to include in this order round. */
  readonly items: readonly CartItem[];
  /** Optional voucher code to lock with quote. */
  readonly voucherCode: string | null;
  /** Whether to immediately create an online payment attempt. */
  readonly payOnlineNow: boolean;
  /** Optional branch UUID override when not yet cached. */
  readonly branchId?: string;
  /** Optional active session UUID override. */
  readonly sessionId?: string;
  /** Optional anti-IDOR QR token for X-Session-Token header. */
  readonly qrToken?: string;
  /** Optional customer tip amount (UC-044 / BR-023). */
  readonly tipAmount?: number;
}

/** Input payload for creating or updating a menu item. */
export interface UpsertMenuItemPayload {
  /** Existing menu item UUID when updating. */
  readonly id?: string;
  /** Display name of dish. */
  readonly name: string;
  /** Menu category display label. */
  readonly category: string;
  /** Target kitchen preparation station. */
  readonly station: KitchenStation;
  /** Base unit price in VND. */
  readonly price: number;
  /** Dish description. */
  readonly description: string;
  /** Optional food image URL. */
  readonly imageUrl?: string;
  /** Optional promotional badge. */
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
  /** Optional SOP preparation steps. */
  readonly recipeSteps?: readonly string[];
  /** Optional portion modifiers. */
  readonly modifiers?: readonly ItemModifier[];
}

/** Input payload for adding a new inventory ingredient. */
export interface AddIngredientPayload {
  /** Optional custom restaurant ingredient SKU (auto-generated when omitted). */
  readonly sku?: string;
  /** Ingredient name. */
  readonly name: string;
  /** Operational food group. */
  readonly category?: string;
  /** Target warehouse UUID. */
  readonly warehouseId: string;
  /** Measurement unit. */
  readonly unit: string;
  /** Initial physical stock quantity. */
  readonly physical: number;
  /** Low-stock warning threshold. */
  readonly minThreshold: number;
  /** Optional primary supplier expiry YYYY-MM-DD. */
  readonly primaryExpiryDate?: string;
  /** Optional opened shelf life in hours. */
  readonly openedShelfLifeHours?: number;
}

/** Input payload for registering a signed food & beverage supplier. */
export interface AddSupplierPayload {
  /** Supplier company name. */
  readonly name: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Supplied product group. */
  readonly category: string;
  /** Framework contract code. */
  readonly contractCode: string;
}

/** Single requested ingredient line when creating a supplier purchase order. */
export interface CreatePurchaseOrderLineInput {
  /** Ingredient UUID. */
  readonly ingredientId: string;
  /** Supplier SKU code saved automatically into supplier_ingredient_skus. */
  readonly supplierSku?: string;
  /** Optional supplier catalog item name. */
  readonly supplierItemName?: string;
  /** Ordered quantity. */
  readonly orderedQty: number;
  /** Negotiated unit cost in VND. */
  readonly unitCost: number;
}

/** Input payload for creating a new supplier purchase order. */
export interface CreatePurchaseOrderPayload {
  /** Branch UUID. */
  readonly branchId: string;
  /** Supplier UUID. */
  readonly supplierId: string;
  /** Order date YYYY-MM-DD. */
  readonly orderDate: string;
  /** Expected delivery date YYYY-MM-DD. */
  readonly expectedDate: string;
  /** Procurement note. */
  readonly note: string;
  /** Requested ingredient lines. */
  readonly lines: readonly CreatePurchaseOrderLineInput[];
}

/** Input payload for creating or updating a promotional voucher. */
export interface CreateVoucherPayload {
  /** Existing campaign UUID or voucher code when updating. */
  readonly originalCode?: string;
  /** Uppercase voucher code. */
  readonly code: string;
  /** Campaign title. */
  readonly campaignName: string;
  /** Discount calculation mode. */
  readonly discountType: "PERCENT" | "FIXED";
  /** Discount percentage or VND value. */
  readonly discountValue: number;
  /** Optional VND cap for PERCENT vouchers. */
  readonly maxDiscountAmount?: number | null;
  /** Minimum order subtotal. */
  readonly minOrderAmount: number;
  /** Redemption quota. */
  readonly usageLimit: number;
  /** Optional start date YYYY-MM-DD. */
  readonly validFrom?: string;
  /** Expiration date YYYY-MM-DD. */
  readonly validUntil: string;
  /** Optional branch scope UUID. */
  readonly branchId?: string | null;
  /** Whether listed publicly in customer quick-pick. */
  readonly isPublic?: boolean;
}

/** Input payload for creating a new system user account. */
export interface CreateUserPayload {
  /** Staff full name. */
  readonly fullName: string;
  /** Login email address. */
  readonly email: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Assigned business role. */
  readonly role: UserRole;
  /** 16-bit RBAC permission bitmask. */
  readonly bitmask: number;
  /** Optional initial password (defaults when created via admin UI). */
  readonly password?: string;
  /** Optional branch assignment UUID. */
  readonly branchId?: string | null;
}

/** Evaluated voucher calculation result returned by evaluateVoucher. */
export interface VoucherEvalResult {
  /** True when voucher code is valid and applicable. */
  readonly ok: boolean;
  /** Vietnamese feedback summary. */
  readonly message: string;
  /** Applied uppercase voucher code or null. */
  readonly appliedCode: string | null;
  /** Discount amount in VND. */
  readonly discountAmount: number;
}

/** Resolved active dining table and session matched by opaque QR token. */
export interface ResolvedQrSession {
  /** Dining table entity. */
  readonly table: DiningTable;
  /** Active dining session. */
  readonly session: TableSession;
}

/** Re-export domain and report types for convenience. */
export type {
  AccountStatus,
  ApiDailyMatrixRow,
  ApiRevenueCostMatrix,
  ApiTipPool,
  BomItem,
  Branch,
  CartItem,
  CustomerReview,
  DiningTable,
  Ingredient,
  ItemModifier,
  KitchenStation,
  LabelTemplateConfig,
  MenuItem,
  OperationResult,
  OrderLine,
  OrderRecord,
  PrepTemplate,
  PurchaseOrder,
  RestaurantState,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  UserAccount,
  UserRole,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
};
