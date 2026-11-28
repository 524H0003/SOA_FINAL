/**
 * Real Restaurant Service - Types. All interfaces and types used by
 * RealRestaurantService.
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

/** Parameters required to submit one hotpot order round. */
export interface PlaceOrderParams {
  readonly tableId: string;
  readonly items: readonly CartItem[];
  readonly voucherCode: string | null;
  readonly payOnlineNow: boolean;
}

/** Input payload for creating or updating a menu item. */
export interface UpsertMenuItemPayload {
  readonly id?: string;
  readonly name: string;
  readonly category: string;
  readonly station: KitchenStation;
  readonly price: number;
  readonly description: string;
  readonly imageUrl?: string;
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
}

/** Input payload for adding a new inventory ingredient. */
export interface AddIngredientPayload {
  readonly name: string;
  readonly category?: string;
  readonly warehouseId: string;
  readonly unit: string;
  readonly physical: number;
  readonly minThreshold: number;
  readonly primaryExpiryDate?: string;
  readonly openedShelfLifeHours?: number;
}

/** Input payload for registering a signed food & beverage supplier. */
export interface AddSupplierPayload {
  readonly name: string;
  readonly phone: string;
  readonly category: string;
  readonly contractCode: string;
}

/** Single requested ingredient line when creating a supplier purchase order. */
export interface CreatePurchaseOrderLineInput {
  readonly ingredientId: string;
  readonly orderedQty: number;
  readonly unitCost: number;
}

/** Input payload for creating a new supplier purchase order. */
export interface CreatePurchaseOrderPayload {
  readonly branchId: string;
  readonly supplierId: string;
  readonly orderDate: string;
  readonly expectedDate: string;
  readonly note: string;
  readonly lines: readonly CreatePurchaseOrderLineInput[];
}

/** Input payload for creating or updating a promotional voucher. */
export interface CreateVoucherPayload {
  readonly originalCode?: string;
  readonly code: string;
  readonly campaignName: string;
  readonly discountType: "PERCENT" | "FIXED";
  readonly discountValue: number;
  readonly maxDiscountAmount?: number | null;
  readonly minOrderAmount: number;
  readonly usageLimit: number;
  readonly validFrom?: string;
  readonly validUntil: string;
  readonly branchId?: string | null;
  readonly isPublic?: boolean;
}

/** Input payload for creating a new system user account. */
export interface CreateUserPayload {
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly bitmask: number;
}

/** Evaluated voucher calculation result returned by evaluateVoucher. */
export interface VoucherEvalResult {
  readonly ok: boolean;
  readonly message: string;
  readonly appliedCode: string | null;
  readonly discountAmount: number;
}

/** Resolved active dining table and session matched by opaque QR token. */
export interface ResolvedQrSession {
  readonly table: DiningTable;
  readonly session: TableSession;
}

/** Input payload for adjusting an ingredient's standard unit cost. */
export interface UpdateIngredientPricePayload {
  readonly branchId: string;
  readonly ingredientId: string;
  readonly oldUnitCost: number;
  readonly newUnitCost: number;
  readonly reason: string;
  readonly updatedBy: string;
}

/** Re-export types for convenience. */
export type {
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
};
