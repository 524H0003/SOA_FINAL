import type {
  CustomerReview,
  DailyStockAvailabilityRecord,
  Ingredient,
  ServiceCall,
  StocktakeLineDetail,
  StocktakeLineSupplier,
  StocktakeRecord,
  StockTransferRecord,
  SupplierSkuMapping,
  UserAccount,
  Voucher,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import { backendRoleToFrontend } from "@/src/utils/formatters";
import type { ApiUserProfile } from "../api/auth";
import type {
  ApiDailyStockAvailability,
  ApiStocktake,
  ApiStockTransfer,
} from "../api/inventory";
import type { ApiSupplierSku, ApiWasteDisposal } from "../api/inventoryOps";
import type { ApiCampaign } from "../api/promotion";
import type { ApiCustomerReview, ApiServiceCall } from "../api/restaurant";

/** Converts numeric or numeric-string API fields to safe JS numbers. */
function toSafeNum(val: number | string | null | undefined): number {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val === "string") {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

/** Type guard verifying plain object values from raw API JSON arrays. */
function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

/** Safely converts unknown JSON field values to strings. */
function toSafeStr(val: unknown): string {
  if (typeof val === "string") {
    return val;
  }
  if (typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }
  return "";
}

/** Safely parses numeric/string unknown field values via toSafeNum. */
function toSafeUnknownNum(val: unknown): number {
  if (typeof val === "number" || typeof val === "string") {
    return toSafeNum(val);
  }
  return 0;
}

/** Parses one supplier mapping entry stored on a persisted stocktake count row. */
function parseStocktakeSupplier(raw: unknown): StocktakeLineSupplier | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const fields = new Map<string, unknown>(Object.entries(raw));
  const supplierId = toSafeStr(fields.get("supplier_id"));
  const supplierSku = toSafeStr(fields.get("supplier_sku"));
  if (!supplierId && !supplierSku) {
    return null;
  }
  const itemName = toSafeStr(fields.get("supplier_item_name"));
  return {
    supplierId,
    supplierName: toSafeStr(fields.get("supplier_name")),
    supplierSku,
    supplierItemName: itemName || undefined,
  };
}

/** Parses one persisted count line from ApiStocktake.counts_json. */
function parseStocktakeLine(raw: unknown): StocktakeLineDetail | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const fields = new Map<string, unknown>(Object.entries(raw));
  const ingredientId = toSafeStr(fields.get("ingredient_id"));
  if (!ingredientId) {
    return null;
  }
  const rawSuppliers = fields.get("suppliers");
  const suppliers: StocktakeLineSupplier[] = Array.isArray(rawSuppliers)
    ? rawSuppliers
        .map(parseStocktakeSupplier)
        .filter((item): item is StocktakeLineSupplier => item !== null)
    : [];
  const skuCode = toSafeStr(fields.get("ingredient_sku"));
  return {
    ingredientId,
    ingredientSku: skuCode || undefined,
    ingredientName: toSafeStr(fields.get("ingredient_name")),
    unit: toSafeStr(fields.get("unit")),
    bookQuantity: toSafeUnknownNum(fields.get("book_quantity")),
    countedQuantity: toSafeUnknownNum(fields.get("counted_quantity")),
    manualLossQuantity: toSafeUnknownNum(fields.get("manual_loss_quantity")),
    variance: toSafeUnknownNum(fields.get("variance")),
    unitCost: toSafeUnknownNum(fields.get("unit_cost")),
    lossQuantity: toSafeUnknownNum(fields.get("loss_quantity")),
    lossValue: toSafeUnknownNum(fields.get("loss_value")),
    suppliers,
  };
}

/** Converts ApiSupplierSku to frontend SupplierSkuMapping. */
export function convertApiSupplierSku(api: ApiSupplierSku): SupplierSkuMapping {
  return {
    id: api.id,
    supplierId: api.supplier_id,
    ingredientId: api.ingredient_id,
    supplierSku: api.supplier_sku,
    supplierItemName: api.supplier_item_name ?? undefined,
  };
}

/** Converts ApiStocktake to frontend StocktakeRecord. */
export function convertApiStocktake(
  api: ApiStocktake,
  branchId: string = "",
): StocktakeRecord {
  const counts = (api.counts_json ?? [])
    .map(parseStocktakeLine)
    .filter((item): item is StocktakeLineDetail => item !== null);
  return {
    id: api.id,
    branchId,
    closedAt: api.closed_at ?? api.counted_at,
    closedBy: api.closed_by ?? "Quản lý kho",
    totalItems: api.total_items,
    discrepancyCount: api.discrepancy_count,
    summary: api.summary ?? `Kiểm kê kho (${api.status})`,
    shrinkageValue:
      api.shrinkage_value !== undefined ? toSafeNum(api.shrinkage_value) : 0,
    shrinkageAlertTriggered: Boolean(api.shrinkage_alert_triggered),
    status: api.status,
    counts,
  };
}

/** Converts ApiWasteDisposal to frontend WasteDisposalRecord. */
export function convertApiWasteDisposal(
  api: ApiWasteDisposal,
  ingredient?: Ingredient,
  fallbackBranchId: string = "",
): WasteDisposalRecord {
  const qty = toSafeNum(api.quantity);
  const unitCost =
    api.unit_cost !== undefined
      ? toSafeNum(api.unit_cost)
      : (ingredient?.unitCost ?? ingredient?.standardUnitCost ?? 0);
  const lossValue =
    api.loss_value !== undefined
      ? toSafeNum(api.loss_value)
      : Math.round(qty * unitCost);
  return {
    id: api.id,
    branchId: api.branch_id ?? fallbackBranchId,
    ingredientId: api.ingredient_id,
    ingredientName: ingredient?.name ?? api.ingredient_id,
    quantity: qty,
    unitCost,
    lossValue,
    unit: ingredient?.unit ?? "đv",
    reasonCategory: api.reason_category,
    reasonDetail: api.reason_detail ?? "",
    createdBy: api.created_by ?? "Quản lý kho",
    createdAt: api.created_at,
  };
}

/** Converts ApiCampaign to frontend Voucher. */
export function convertApiCampaignToVoucher(api: ApiCampaign): Voucher {
  return {
    id: api.id,
    code: api.code,
    campaignName: api.name,
    discountType: api.discount_type === "PERCENT" ? "PERCENT" : "FIXED",
    discountValue: toSafeNum(api.discount_value),
    maxDiscountAmount:
      api.max_discount !== undefined && api.max_discount !== null
        ? toSafeNum(api.max_discount)
        : null,
    minOrderAmount: toSafeNum(api.min_order_amount),
    usageLimit: api.usage_limit ?? 1000,
    heldCount: api.held_count ?? 0,
    consumedCount: api.consumed_count ?? 0,
    releasedCount: api.released_count ?? 0,
    totalDiscountApplied:
      api.total_discount_applied !== undefined
        ? toSafeNum(api.total_discount_applied)
        : undefined,
    validFrom: api.starts_at.slice(0, 10),
    validUntil: api.ends_at.slice(0, 10),
    branchId: api.branch_id ?? null,
    isPublic: api.is_public,
    isActive: api.is_active,
  };
}

/** Converts ApiUserProfile to frontend UserAccount. */
export function convertApiUserToAccount(api: ApiUserProfile): UserAccount {
  return {
    id: api.id ?? api.user_id ?? "",
    email: api.email,
    phone: api.phone ?? "",
    fullName: api.full_name,
    role: backendRoleToFrontend(api.role_name),
    bitmask: api.permissions_bitmask,
    status: api.is_active ? "ACTIVE" : "LOCKED",
    branchId: api.branch_id ?? null,
  };
}

/** Converts ApiServiceCall to frontend ServiceCall. */
export function convertApiServiceCall(api: ApiServiceCall): ServiceCall {
  return {
    id: api.id,
    branchId: api.branch_id,
    tableNumber: api.table_number ?? "",
    requestType: api.request_type,
    resolved:
      api.resolved === true || (api.status ?? "").toUpperCase() === "RESOLVED",
    createdAt: api.created_at,
  };
}

/** Converts ApiCustomerReview to frontend CustomerReview. */
export function convertApiReview(api: ApiCustomerReview): CustomerReview {
  return {
    id: api.id,
    branchId: api.branch_id,
    tableNumber: api.table_number ?? "",
    customerName: api.customer_name ?? undefined,
    customerPhone: api.customer_phone ?? undefined,
    rating: api.rating,
    topic: api.topic ?? "Món ăn",
    comment: api.comment ?? "",
    createdAt: api.created_at,
  };
}

/** Converts ApiStockTransfer to frontend StockTransferRecord. */
export function convertApiStockTransfer(
  api: ApiStockTransfer,
): StockTransferRecord {
  return {
    id: api.id,
    documentNo: api.document_no,
    sourceWarehouseId: api.source_warehouse_id,
    destWarehouseId: api.dest_warehouse_id,
    status: api.status,
    requestedAt: api.requested_at,
    shippedAt: api.shipped_at ?? null,
    receivedAt: api.received_at ?? null,
    notes: api.notes ?? null,
    lines: api.lines.map((line) => ({
      id: line.id,
      ingredientId: line.ingredient_id,
      lotNo: line.lot_no,
      expiryDate: line.expiry_date,
      requestedQty: toSafeNum(line.requested_qty),
      shippedQty: toSafeNum(line.shipped_qty),
      receivedQty: toSafeNum(line.received_qty),
      unit: line.unit,
      status: line.status,
    })),
  };
}

/** Converts ApiDailyStockAvailability to frontend DailyStockAvailabilityRecord. */
export function convertApiDailyAvailability(
  api: ApiDailyStockAvailability,
): DailyStockAvailabilityRecord {
  return {
    id: api.id,
    branchId: api.branch_id,
    shiftDate: api.shift_date,
    menuItemId: api.menu_item_id,
    maxServings: api.max_servings,
    mainMaxServings: api.main_max_servings ?? 0,
    isLowStock: api.is_low_stock,
    needsReplenishment: api.needs_replenishment ?? false,
    isAvailable: api.is_available,
    limitingIngredientId: api.limiting_ingredient_id ?? null,
  };
}
