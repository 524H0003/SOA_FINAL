/**
 * Real Restaurant Service - Utilities & DTO Converters. Strictly typed mappers
 * transforming backend microservice snake_case responses into frontend domain
 * models without type assertions or `any`.
 */

import type {
  BomItem,
  Branch,
  CustomerReview,
  DiningTable,
  Ingredient,
  KitchenStation,
  MenuItem,
  OrderLine,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  PrepTemplate,
  PurchaseOrder,
  PurchaseOrderStatus,
  ServiceCall,
  ShelfLifeLabel,
  ShelfLifeLabelStatus,
  ShelfLifeLabelType,
  StocktakeRecord,
  Supplier,
  TableSession,
  TableStatus,
  UserAccount,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import { backendRoleToFrontend } from "@/src/utils/formatters";
import type { ApiUserProfile } from "../api/auth";
import type {
  ApiIngredient,
  ApiStockBalance,
  ApiStocktake,
  ApiWarehouse,
} from "../api/inventory";
import type {
  ApiPrepTemplate,
  ApiPurchaseOrder,
  ApiShelfLifeLabel,
  ApiSupplier,
  ApiWasteDisposal,
} from "../api/inventoryOps";
import type { ApiOrder, ApiOrderItem } from "../api/order";
import type { ApiCampaign } from "../api/promotion";
import type {
  ApiBranch,
  ApiCustomerReview,
  ApiMenuItem,
  ApiServiceCall,
  ApiTable,
  ApiTableSession,
} from "../api/restaurant";

/** Safely coerces backend numeric or decimal string values into finite numbers. */
export function toNum(
  value: number | string | null | undefined,
  fallback: number = 0,
): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/** Computes available stock: physical minus active hold and daily consumed. */
export function computeAvailableStock(ing: Ingredient): number {
  const val = ing.physical - ing.hold - ing.consumedToday;
  return Math.max(0, Number(val.toFixed(3)));
}

/** Narrows backend station code into a valid KitchenStation union value. */
export function toKitchenStation(value: string | undefined): KitchenStation {
  switch ((value ?? "").toUpperCase()) {
    case "COLD_PREP":
      return "COLD_PREP";
    case "BAR":
      return "BAR";
    default:
      return "HOT_POT";
  }
}

/** Narrows backend table status string into a valid TableStatus union value. */
export function toTableStatus(value: string | undefined): TableStatus {
  switch ((value ?? "").toUpperCase()) {
    case "OCCUPIED":
      return "OCCUPIED";
    case "RESERVED":
      return "RESERVED";
    case "OUT_OF_SERVICE":
      return "OUT_OF_SERVICE";
    default:
      return "AVAILABLE";
  }
}

/** Maps Phase 4 Order Service states into frontend KDS OrderStatus values. */
export function toOrderStatus(value: string | null | undefined): OrderStatus {
  switch ((value ?? "").toUpperCase()) {
    case "CONFIRMED":
      return "PENDING_KITCHEN";
    case "PREPARING":
      return "PREPARING";
    case "SERVED":
      return "SERVED";
    case "COMPLETED":
      return "COMPLETED";
    case "CANCELLED":
    case "FAILED":
      return "CANCELLED";
    case "PENDING":
    case "INVENTORY_RESERVED":
    case "PAYMENT_PENDING":
      return "AWAITING_CONFIRMATION";
    default:
      return "AWAITING_CONFIRMATION";
  }
}

/** Derives frontend PaymentStatus from backend Order payment confirmation flag. */
export function toPaymentStatus(order: ApiOrder): PaymentStatus {
  if (order.payment_succeeded) {
    return "PAID_ONLINE";
  }
  return "UNPAID";
}

/** Narrows backend purchase order status string. */
function toPoStatus(value: string | null | undefined): PurchaseOrderStatus {
  switch ((value ?? "").toUpperCase()) {
    case "RECEIVED":
      return "RECEIVED";
    case "CANCELLED":
      return "CANCELLED";
    default:
      return "PENDING";
  }
}

/** Narrows backend shelf-life label type string. */
function toLabelType(value: string | null | undefined): ShelfLifeLabelType {
  return (value ?? "").toUpperCase() === "PREP_BATCH"
    ? "PREP_BATCH"
    : "RAW_OPENED";
}

/** Narrows backend shelf-life label lifecycle state. */
function toLabelStatus(value: string | null | undefined): ShelfLifeLabelStatus {
  switch ((value ?? "").toUpperCase()) {
    case "PENDING_DISPOSAL":
      return "PENDING_DISPOSAL";
    case "DISPOSED":
    case "CANCELLED":
      return "DISPOSED";
    default:
      return "ACTIVE";
  }
}

/** Converts ApiBranch to frontend Branch. */
export function convertApiBranch(api: ApiBranch): Branch {
  return {
    id: api.id,
    restaurantId: api.restaurant_id,
    name: api.name,
    address: api.address,
    phone: api.phone ?? "",
    isActive: api.is_active,
  };
}

/** Converts ApiTable to frontend DiningTable. */
export function convertApiTable(
  api: ApiTable,
  activeSessionId: string | null = null,
  areaName?: string,
): DiningTable {
  return {
    id: api.id,
    branchId: api.branch_id,
    tableNumber: api.table_number,
    areaName: areaName?.trim() || api.area_name?.trim() || "Tầng 1",
    capacity: api.capacity,
    status: toTableStatus(api.status),
    activeSessionId,
  };
}

/** Converts ApiTableSession to frontend TableSession. */
export function convertApiTableSession(
  api: ApiTableSession,
  roundCount: number = 0,
): TableSession {
  return {
    id: api.id,
    qrToken: api.qr_token,
    branchId: api.branch_id,
    tableId: api.table_id,
    openedAt: api.opened_at,
    roundCount,
  };
}

/** Narrows backend badge code into a valid MenuItem badge union value. */
export function toMenuItemBadge(
  value: string | null | undefined,
): MenuItem["badge"] {
  switch ((value ?? "").trim().toUpperCase()) {
    case "HOT":
      return "HOT";
    case "NEW":
      return "NEW";
    case "BEST_SELLER":
      return "BEST_SELLER";
    default:
      return undefined;
  }
}

/** Converts ApiMenuItem to frontend MenuItem with attached BOM lines. */
export function convertApiMenuItem(
  api: ApiMenuItem,
  bom: readonly BomItem[] = [],
): MenuItem {
  return {
    id: api.id,
    category: api.category_name?.trim() || "Món lẩu & Nhúng",
    station: toKitchenStation(api.station),
    name: api.name,
    description: api.description ?? "",
    price: toNum(api.price),
    isAvailable: api.is_available,
    modifiers: (api.modifiers ?? [])
      .filter((m) => m.is_active)
      .map((m) => ({
        id: m.id,
        name: m.name,
        quantityFactor: toNum(m.quantity_factor, 1),
        additionalPrice: toNum(m.price_delta, 0),
      })),
    bom,
    imageUrl: normalizeImageUrl(api.image_url),
    badge: toMenuItemBadge(api.badge),
  };
}

/**
 * Extracts direct data URI or relative /media path so images load on both
 * localhost and ngrok.
 */
function normalizeImageUrl(raw: string | null | undefined): string | undefined {
  if (!raw) {
    return undefined;
  }
  const dataIdx = raw.indexOf("data:image/");
  if (dataIdx !== -1) {
    return raw.slice(dataIdx);
  }
  if (raw.startsWith("http://localhost/media/")) {
    return raw.replace("http://localhost", "");
  }
  return raw;
}

/** Converts ApiOrderItem to frontend OrderLine. */
export function convertApiOrderItem(item: ApiOrderItem): OrderLine {
  return {
    menuItemId: item.menu_item_id,
    name: item.menu_item_name,
    station: toKitchenStation(item.station),
    modifierName: item.modifier_name ?? "Tiêu chuẩn",
    quantityFactor: toNum(item.quantity_factor, 1),
    unitPrice: toNum(item.unit_price),
    quantity: item.quantity,
    note: item.item_note ?? "",
    isReady: item.is_ready,
    isDelivered: item.status === "DELIVERED",
  };
}

/** Converts ApiOrder to frontend OrderRecord. */
export function convertApiOrder(
  api: ApiOrder,
  tableNumber: string = "",
): OrderRecord {
  return {
    id: api.id,
    branchId: api.branch_id,
    tableId: api.table_id ?? "",
    tableNumber: tableNumber || api.table_id?.slice(0, 6) || "POS",
    sessionId: api.session_id ?? "",
    roundNumber: api.round_number,
    lines: api.items.map(convertApiOrderItem),
    subtotal: toNum(api.subtotal_amount),
    voucherCode: null,
    discountAmount: toNum(api.discount_amount),
    finalTotal: toNum(api.total_amount),
    status: toOrderStatus(api.status),
    paymentStatus: toPaymentStatus(api),
    ingredientsPicked: api.stock_consumed,
    receiptId: api.payment_succeeded ? `RCP-${api.id.slice(0, 8)}` : null,
    createdAt: api.created_at,
  };
}

/** Converts ApiWarehouse to frontend Warehouse. */
export function convertApiWarehouse(api: ApiWarehouse): Warehouse {
  return {
    id: api.id,
    branchId: api.branch_id,
    name: api.name,
    warehouseType: api.warehouse_type,
    parentWarehouseId: api.parent_warehouse_id,
    isDefault: api.is_default,
    storageType: api.storage_type ?? "Kho tổng",
    location: api.location ?? null,
    isActive: api.is_active ?? true,
  };
}

/** Converts ApiIngredient + optional ApiStockBalance to frontend Ingredient. */
export function convertApiIngredient(
  api: ApiIngredient,
  stock?: ApiStockBalance,
): Ingredient {
  return {
    id: api.id,
    warehouseId: stock?.warehouse_id ?? "",
    name: api.name,
    category: api.category ?? undefined,
    unit: api.unit,
    physical: toNum(stock?.physical ?? stock?.physical_qty),
    hold: toNum(stock?.reserved ?? stock?.reserved_qty),
    consumedToday: 0,
    minThreshold: toNum(api.min_stock_level),
    primaryExpiryDate:
      stock?.primary_expiry_date ?? api.primary_expiry_date ?? undefined,
    openedShelfLifeHours: api.opened_shelf_life_hours ?? undefined,
    storageCondition:
      api.storage_condition && api.storage_condition !== "CHILLED"
        ? api.storage_condition
        : "0–5°C",
    unitCost: toNum(api.unit_cost),
    standardUnitCost: toNum(api.unit_cost),
    supplierRef: api.supplier_ref ?? undefined,
    isActive: api.is_active ?? true,
    specification: api.specification ?? undefined,
    usageInstructions: api.usage_instructions ?? undefined,
    imageUrl: api.image_url ?? undefined,
  };
}

/** Converts ApiSupplier to frontend Supplier. */
export function convertApiSupplier(api: ApiSupplier): Supplier {
  return {
    id: api.id,
    name: api.name,
    phone: api.phone ?? "",
    category: api.category ?? "Tổng hợp",
    contractCode: api.contract_code ?? "",
    isActive: api.is_active,
  };
}

/** Converts ApiPurchaseOrder to frontend PurchaseOrder. */
export function convertApiPurchaseOrder(
  api: ApiPurchaseOrder,
  supplierName: string = "",
  ingredientNames?: ReadonlyMap<string, string>,
): PurchaseOrder {
  return {
    id: api.id,
    branchId: api.branch_id,
    supplierId: api.supplier_id,
    supplierName: supplierName || api.supplier_id,
    orderDate: api.order_date ?? api.created_at.slice(0, 10),
    expectedDate: api.expected_date ?? api.created_at.slice(0, 10),
    receivedAt:
      api.received_at ??
      ((api.status ?? "").toUpperCase() === "RECEIVED" ? api.created_at : null),
    status: toPoStatus(api.status),
    note: api.order_note ?? api.note ?? "",
    lines: (api.lines ?? []).map((line) => ({
      ingredientId: line.ingredient_id,
      ingredientName:
        line.ingredient_name ??
        ingredientNames?.get(line.ingredient_id) ??
        line.ingredient_id,
      unit: line.unit,
      orderedQty: toNum(line.ordered_qty),
      receivedQty: toNum(line.received_qty),
      unitCost: toNum(line.unit_cost),
    })),
  };
}

/** Converts ApiStocktake to frontend StocktakeRecord. */
export function convertApiStocktake(
  api: ApiStocktake,
  branchId: string = "",
): StocktakeRecord {
  return {
    id: api.id,
    branchId,
    closedAt: api.closed_at ?? api.counted_at,
    closedBy: api.closed_by ?? "Quản lý chi nhánh",
    totalItems: api.total_items,
    discrepancyCount: api.discrepancy_count,
    summary: api.summary ?? `Kiểm kê kho (${api.status})`,
  };
}

/** Converts ApiPrepTemplate to frontend PrepTemplate. */
export function convertApiPrepTemplate(
  api: ApiPrepTemplate,
  sourceIngredientName: string = "",
): PrepTemplate {
  return {
    id: api.id,
    name: api.name,
    sourceIngredientId: api.source_ingredient_id ?? "",
    sourceIngredientName,
    unit: api.unit,
    prepShelfLifeHours: api.prep_shelf_life_hours,
    storageCondition:
      api.storage_condition && api.storage_condition !== "CHILLED"
        ? api.storage_condition
        : "0–5°C",
    code: api.code ?? undefined,
    isActive: api.is_active ?? true,
  };
}

/** Converts ApiShelfLifeLabel to frontend ShelfLifeLabel. */
export function convertApiShelfLifeLabel(
  api: ApiShelfLifeLabel,
): ShelfLifeLabel {
  return {
    id: api.id,
    branchId: api.branch_id,
    labelType: toLabelType(api.label_type),
    ingredientId: api.ingredient_id,
    itemName: api.item_name ?? api.batch_qty_label,
    batchQtyLabel: api.batch_qty_label,
    deductStockQty: toNum(api.deduct_stock_qty),
    unit: api.unit ?? "",
    startedAt: api.started_at ?? api.prepared_at ?? "",
    effectiveExpiryAt: api.effective_expiry_at,
    status: toLabelStatus(api.status),
    createdBy: api.created_by ?? api.printed_by ?? "",
  };
}

/** Converts ApiWasteDisposal to frontend WasteDisposalRecord. */
export function convertApiWasteDisposal(
  api: ApiWasteDisposal,
  ingredient?: Ingredient,
): WasteDisposalRecord {
  return {
    id: api.id,
    branchId: api.branch_id,
    ingredientId: api.ingredient_id,
    ingredientName: ingredient?.name ?? api.ingredient_id,
    quantity: toNum(api.quantity),
    unit: ingredient?.unit ?? "đv",
    reasonCategory: api.reason_category,
    reasonDetail: api.reason_detail ?? "",
    createdBy: api.created_by ?? "Quản lý chi nhánh",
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
    discountValue: toNum(api.discount_value),
    maxDiscountAmount:
      api.max_discount !== undefined && api.max_discount !== null
        ? toNum(api.max_discount)
        : null,
    minOrderAmount: toNum(api.min_order_amount),
    usageLimit: api.usage_limit ?? 1000,
    heldCount: api.held_count ?? 0,
    consumedCount: api.consumed_count ?? 0,
    releasedCount: api.released_count ?? 0,
    totalDiscountApplied:
      api.total_discount_applied !== undefined
        ? toNum(api.total_discount_applied)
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
