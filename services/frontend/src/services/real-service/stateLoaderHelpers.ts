/** Shared helper utilities and empty state factory for StateLoaderService. */

import type { RestaurantState } from "@/src/types/restaurant";
import type { ApiResult } from "../api";

const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";

/** Returns whether the browser session currently holds a guest QR token. */
export function hasStoredQrToken(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    (window.sessionStorage.getItem(QR_TOKEN_STORAGE_KEY) ?? "").trim().length >
    0
  );
}

/** Extracts successful array payload or falls back to empty array. */
export function unwrapArray<T>(
  settled: PromiseSettledResult<ApiResult<readonly T[]>>,
): readonly T[] {
  if (
    settled.status === "fulfilled" &&
    settled.value.ok &&
    Array.isArray(settled.value.data)
  ) {
    return settled.value.data;
  }
  return [];
}

/** Conditionally invokes an array API endpoint when user holds permission bit. */
export function requestArray<T>(
  userBitmask: number,
  requiredPermission: number,
  request: () => Promise<ApiResult<readonly T[]>>,
): Promise<ApiResult<readonly T[]>> {
  return requestArrayIf((userBitmask & requiredPermission) !== 0, request);
}

/** Conditionally invokes an array API endpoint based on a boolean guard. */
export function requestArrayIf<T>(
  condition: boolean,
  request: () => Promise<ApiResult<readonly T[]>>,
): Promise<ApiResult<readonly T[]>> {
  return condition ? request() : Promise.resolve({ ok: true, data: [] });
}

/** Creates an empty RestaurantState shell bound to an active branch id. */
export function createEmptyRestaurantState(
  activeBranchId: string = "",
): RestaurantState {
  return {
    branches: [],
    activeBranchId,
    tables: [],
    sessions: [],
    menuItems: [],
    warehouses: [],
    warehouseStocks: [],
    ingredients: [],
    prepTemplates: [],
    shelfLifeLabels: [],
    labelTemplateConfig: undefined,
    suppliers: [],
    supplierSkus: [],
    purchaseOrders: [],
    stocktakeHistory: [],
    wasteRecords: [],
    orders: [],
    vouchers: [],
    users: [],
    serviceCalls: [],
    reviews: [],
    activities: [],
    orderSequence: 0,
  };
}
