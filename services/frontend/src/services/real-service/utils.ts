/**
 * Real Restaurant Service - Utilities. Pure utility functions used by
 * RealRestaurantService.
 */

import type { Ingredient } from "@/src/types/restaurant";

/** Computes available stock: physical minus active hold and daily consumed. */
export function computeAvailableStock(ing: Ingredient): number {
  const val = ing.physical - ing.hold - ing.consumedToday;
  return Math.max(0, Number(val.toFixed(3)));
}

/** Converts API Voucher to frontend Voucher. */
export function convertApiVoucherToFrontend(apiVoucher: any): any {
  return {
    code: apiVoucher.code,
    campaignName: apiVoucher.campaign_id,
    discountType:
      apiVoucher.discount_type === "percentage" ? "PERCENT" : "FIXED",
    discountValue: apiVoucher.discount_value,
    minOrderAmount: apiVoucher.min_order_amount,
    usageLimit: apiVoucher.usage_limit,
    heldCount: 0,
    consumedCount: apiVoucher.used_count,
    releasedCount: 0,
    validFrom: apiVoucher.start_date?.slice(0, 10),
    validUntil: apiVoucher.end_date?.slice(0, 10),
  };
}

/** Converts API Ingredient to frontend Ingredient. */
export function convertApiIngredientToFrontend(apiIngredient: any): Ingredient {
  return {
    id: apiIngredient.id,
    warehouseId: apiIngredient.warehouse_id,
    name: apiIngredient.name,
    category: apiIngredient.category,
    unit: apiIngredient.unit,
    physical: apiIngredient.physical_quantity ?? apiIngredient.quantity ?? 0,
    hold: apiIngredient.reserved_quantity ?? apiIngredient.hold_quantity ?? 0,
    consumedToday: apiIngredient.consumed_today ?? 0,
    minThreshold: apiIngredient.min_stock_level,
    primaryExpiryDate: apiIngredient.primary_expiry_date,
    openedShelfLifeHours: apiIngredient.opened_shelf_life_hours,
  };
}

/** Converts API Warehouse to frontend Warehouse. */
export function convertApiWarehouseToFrontend(apiWarehouse: any): any {
  return {
    id: apiWarehouse.id,
    branchId: apiWarehouse.branch_id,
    name: apiWarehouse.name,
    storageType: apiWarehouse.address,
  };
}

/** Converts API Table to frontend DiningTable. */
export function convertApiTableToFrontend(
  apiTable: any,
  areaName?: string,
): any {
  return {
    id: apiTable.id,
    branchId: apiTable.branch_id,
    tableNumber: apiTable.table_number,
    areaName: areaName?.trim() || apiTable.area_name || "Tầng 1",
    capacity: apiTable.capacity,
    status: apiTable.status || "AVAILABLE",
    activeSessionId: apiTable.active_session_id ?? null,
  };
}

/** Converts API TableSession to frontend TableSession. */
export function convertApiTableSessionToFrontend(apiSession: any): any {
  return {
    id: apiSession.id,
    qrToken: apiSession.session_code,
    branchId: apiSession.branch_id,
    tableId: apiSession.table_id,
    openedAt: apiSession.opened_at,
    roundCount: 0,
  };
}

/** Converts API Stocktake to frontend StocktakeRecord. */
export function convertApiStocktakeToFrontend(apiStocktake: any): any {
  return {
    id: apiStocktake.id,
    branchId: apiStocktake.branch_id,
    closedAt: apiStocktake.stocktake_date,
    closedBy: apiStocktake.closed_by || "Quản lý chi nhánh",
    totalItems: apiStocktake.counted_items?.length || 0,
    discrepancyCount: 0,
    summary: "Stocktake completed",
  };
}
