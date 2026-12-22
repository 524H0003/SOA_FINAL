/**
 * Inventory catalog, stock, BOM recipes, and stocktake API module aligned with
 * Phase 3 `inventory-service` endpoints (all prefixed with `/api/v1/`).
 */

import { apiClient, type ApiResult } from "./client";

/** Warehouse returned by /api/v1/warehouses. */
export interface ApiWarehouse {
  /** Warehouse UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Warehouse name. */
  readonly name: string;
  /** Warehouse type: MAIN or ZONE. */
  readonly warehouse_type: "MAIN" | "ZONE";
  /** Parent warehouse UUID (required for ZONE, null for MAIN). */
  readonly parent_warehouse_id: string | null;
  /** Whether this is the default warehouse for the branch. */
  readonly is_default: boolean;
  /** Storage type e.g. COLD / DRY. */
  readonly storage_type?: string | null;
  /** Optional physical location/address. */
  readonly location?: string | null;
  /** Whether the warehouse is active. */
  readonly is_active?: boolean;
}

/** Ingredient returned by /api/v1/ingredients. */
export interface ApiIngredient {
  /** Ingredient UUID. */
  readonly id: string;
  /** Restaurant-owned ingredient SKU code (e.g. NVL-XXXXXXXX). */
  readonly sku?: string | null;
  /** Ingredient name. */
  readonly name: string;
  /** Category label. */
  readonly category?: string | null;
  /** Measurement unit. */
  readonly unit: string;
  /** Unit cost in VND. */
  readonly unit_cost: number | string;
  /** Minimum stock alert threshold. */
  readonly min_stock_level?: number | string;
  /** Post-open shelf life hours. */
  readonly opened_shelf_life_hours?: number | null;
  /** Storage temperature/condition. */
  readonly storage_condition?: string | null;
  /** Primary expiry date YYYY-MM-DD. */
  readonly primary_expiry_date?: string | null;
  /** Optional supplier reference (supplier id, contract code, or name). */
  readonly supplier_ref?: string | null;
  /** Whether ingredient is active (ON/OFF). */
  readonly is_active?: boolean;
  readonly specification?: string | null;
  readonly usage_instructions?: string | null;
  readonly image_url?: string | null;
  readonly updated_at?: string | null;
}

/** Stock balance row returned by /api/v1/stock (StockItemResponse). */
export interface ApiStockBalance {
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Warehouse UUID. */
  readonly warehouse_id: string;
  /** Physical quantity on hand (canonical backend StockItemResponse field). */
  readonly physical?: number | string;
  /** Active reserved quantity (canonical backend StockItemResponse field). */
  readonly reserved?: number | string;
  /** Available sellable quantity (canonical backend StockItemResponse field). */
  readonly primary_expiry_date?: string | null;
  readonly available?: number | string;
  /** Legacy physical quantity alias. */
  readonly physical_qty?: number | string;
  /** Legacy reserved quantity alias. */
  readonly reserved_qty?: number | string;
  /** Legacy available quantity alias. */
  readonly available_qty?: number | string;
}

/** Envelope returned by GET /api/v1/stock (StockQueryResponse). */
interface ApiStockQueryResponse {
  /** Branch UUID. */
  readonly branch_id?: string;
  /** Warehouse UUID. */
  readonly warehouse_id?: string;
  /** Total stock items count. */
  readonly total_items?: number;
  /** Low stock items count. */
  readonly low_stock_count?: number;
  /** Stock balance rows. */
  readonly items: readonly ApiStockBalance[];
}

/** Active recipe BOM returned by /api/v1/recipes. */
export interface ApiRecipe {
  /** Recipe UUID. */
  readonly id: string;
  /** Menu item UUID. */
  readonly menu_item_id: string;
  /** BOM version number. */
  readonly version: number;
  /** Active flag. */
  readonly is_active: boolean;
  /** BOM ingredient lines. */
  readonly items: readonly {
    readonly id: string;
    readonly ingredient_id: string;
    readonly quantity_per_unit: number | string;
    readonly unit: string;
  }[];
}

/** Stocktake audit record returned by /api/v1/stocktakes. */
export interface ApiStocktake {
  /** Stocktake UUID. */
  readonly id: string;
  /** Warehouse UUID. */
  readonly warehouse_id: string;
  /** User who started the stocktake. */
  readonly counted_by: string;
  /** Stocktake start timestamp. */
  readonly counted_at: string;
  /** Number of items included in the snapshot. */
  readonly total_items: number;
  /** Number of items with a counted variance. */
  readonly discrepancy_count: number;
  /** Optional audit summary. */
  readonly summary: string | null;
  /** Stock values captured when the stocktake started. */
  readonly snapshot_json: readonly Record<string, unknown>[];
  /** Physical counts recorded for this stocktake. */
  readonly counts_json: readonly Record<string, unknown>[];
  /** Pulled same-day inbound receipts summary. */
  readonly pulled_receipts_json?: readonly Record<string, unknown>[];
  /** Pulled same-day BOM + waste exports summary. */
  readonly pulled_exports_json?: readonly Record<string, unknown>[];
  /** Monetary shrinkage value in VND. */
  readonly shrinkage_value?: number | string;
  /** Alert threshold in VND (default 50,000,000). */
  readonly shrinkage_alert_threshold?: number | string;
  /** True when shrinkage meets/exceeds alert threshold. */
  readonly shrinkage_alert_triggered?: boolean;
  /** User who closed the stocktake, if closed. */
  readonly closed_by: string | null;
  /** Stocktake close timestamp, if closed. */
  readonly closed_at: string | null;
  /** Lifecycle status, OPEN or CLOSED. */
  readonly status: string;
}

/** Inventory core catalog, stock, BOM, and stocktake API adapter. */
/** One ingredient unit-cost change audit entry (UC-038). */
export interface ApiIngredientPriceHistory {
  readonly id: string;
  readonly ingredient_id: string;
  readonly old_unit_cost: number | string;
  readonly new_unit_cost: number | string;
  readonly updated_by: string;
  readonly effective_at: string;
}

/** Ingredient current cost with recent price history (UC-038). */
export interface ApiIngredientPriceEntry {
  readonly ingredient_id: string;
  readonly name: string;
  readonly unit: string;
  readonly unit_cost: number | string;
  readonly history: readonly ApiIngredientPriceHistory[];
}

/** Stock transfer line returned by /api/v1/stock-transfers. */
export interface ApiStockTransferLine {
  readonly id: string;
  readonly transfer_id: string;
  readonly ingredient_id: string;
  readonly lot_no: string;
  readonly expiry_date: string;
  readonly requested_qty: number | string;
  readonly shipped_qty: number | string;
  readonly received_qty: number | string;
  readonly unit: string;
  readonly status: string;
}

/** Stock transfer document returned by /api/v1/stock-transfers. */
export interface ApiStockTransfer {
  readonly id: string;
  readonly document_no: string;
  readonly source_warehouse_id: string;
  readonly dest_warehouse_id: string;
  readonly status: string;
  readonly requested_by: string;
  readonly requested_at: string;
  readonly shipped_at?: string | null;
  readonly received_at?: string | null;
  readonly notes?: string | null;
  readonly lines: readonly ApiStockTransferLine[];
}

/** Daily dish availability entry returned by /api/v1/availability. */
export interface ApiDailyStockAvailability {
  readonly id: string;
  readonly branch_id: string;
  readonly shift_date: string;
  readonly menu_item_id: string;
  readonly max_servings: number;
  readonly main_max_servings?: number;
  readonly is_low_stock: boolean;
  readonly needs_replenishment?: boolean;
  readonly is_available: boolean;
  readonly limiting_ingredient_id?: string | null;
}

/**
 * Shrinkage reset audit entry returned by
 * /api/v1/stocktakes/{id}/shrinkage-audits or /shrinkage-summary.
 */
export interface ApiShrinkageResetAudit {
  readonly id: string;
  readonly stocktake_id?: string | null;
  readonly warehouse_id: string;
  readonly previous_shrinkage_value: number | string;
  readonly reason: string;
  readonly reset_by: string;
  readonly reset_at: string;
}

/** Branch monthly combined shrinkage rollup (waste + stocktake) against ceiling. */
export interface ApiMonthlyShrinkageSummary {
  readonly branch_id: string;
  readonly month_key: string;
  readonly waste_loss_value: number | string;
  readonly stocktake_loss_value: number | string;
  readonly total_shrinkage_value: number | string;
  readonly ceiling_threshold: number | string;
  readonly usage_percent: number | string;
  readonly is_over_ceiling: boolean;
  readonly can_reset_this_month: boolean;
  readonly last_reset_at?: string | null;
  readonly last_reset_by?: string | null;
  readonly last_reset_reason?: string | null;
  readonly audits: readonly ApiShrinkageResetAudit[];
}

export const inventoryApi = {
  /** Lists warehouses for a branch. */
  async listWarehouses(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiWarehouse[]>> {
    return apiClient.get<readonly ApiWarehouse[]>("/api/v1/warehouses", {
      params,
      errorPrefix: "Failed to list warehouses",
    });
  },

  /** Creates a warehouse. */
  async createWarehouse(data: {
    readonly branch_id: string;
    readonly name: string;
    readonly warehouse_type?: "MAIN" | "ZONE";
    readonly parent_warehouse_id?: string | null;
    readonly is_default?: boolean;
    readonly storage_type?: string;
  }): Promise<ApiResult<ApiWarehouse>> {
    return apiClient.post<ApiWarehouse>("/api/v1/warehouses", data, {
      errorPrefix: "Failed to create warehouse",
    });
  },

  /** Soft-deletes a warehouse when no stock/children block removal. */
  async deleteWarehouse(id: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/warehouses/${id}`, {
      errorPrefix: "Failed to delete warehouse",
    });
  },

  /** Lists catalog ingredients. */
  async listIngredients(): Promise<ApiResult<readonly ApiIngredient[]>> {
    return apiClient.get<readonly ApiIngredient[]>("/api/v1/ingredients", {
      errorPrefix: "Failed to list ingredients",
    });
  },

  /** Fetches a single ingredient by UUID. */
  async getIngredient(id: string): Promise<ApiResult<ApiIngredient>> {
    return apiClient.get<ApiIngredient>(`/api/v1/ingredients/${id}`, {
      errorPrefix: "Failed to get ingredient",
    });
  },

  /** Creates an ingredient with optional opening stock (UC-019). */
  async createIngredient(data: {
    readonly branch_id: string;
    readonly sku?: string;
    readonly name: string;
    readonly category: string;
    readonly unit: string;
    readonly min_threshold: number;
    readonly initial_quantity?: number;
    readonly primary_expiry_date?: string;
  }): Promise<ApiResult<ApiIngredient>> {
    return apiClient.post<ApiIngredient>("/api/v1/ingredients", data, {
      errorPrefix: "Failed to create ingredient",
    });
  },

  /** Lists ingredient prices with change history (UC-038). */
  async listPrices(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiIngredientPriceEntry[]>> {
    return apiClient.get<readonly ApiIngredientPriceEntry[]>(
      "/api/v1/ingredients/prices",
      { params, errorPrefix: "Failed to list ingredient prices" },
    );
  },

  /** Updates ingredient unit cost with history (UC-038). */
  async updateIngredientPrice(
    id: string,
    unitCost: number,
  ): Promise<ApiResult<ApiIngredient>> {
    return apiClient.patch<ApiIngredient>(
      `/api/v1/ingredients/${id}/price`,
      { unit_cost: unitCost },
      { errorPrefix: "Failed to update ingredient price" },
    );
  },

  /**
   * Lists live warehouse stock balances (UC-020), unwrapping
   * StockQueryResponse.items.
   */
  async listStock(params?: {
    readonly warehouse_id?: string;
    readonly branch_id?: string;
    readonly warehouse_type?: string;
  }): Promise<ApiResult<readonly ApiStockBalance[]>> {
    const res = await apiClient.get<
      readonly ApiStockBalance[] | ApiStockQueryResponse
    >("/api/v1/stock", {
      params,
      errorPrefix: "Failed to list stock",
    });
    if (!res.ok) {
      return res;
    }
    const items: readonly ApiStockBalance[] =
      "items" in res.data ? res.data.items : res.data;
    return { ok: true, data: items };
  },

  /** Posts a direct stock receipt batch (UC-022). */
  async createStockReceipt(data: {
    readonly warehouse_id: string;
    readonly notes?: string;
    readonly items: readonly {
      readonly ingredient_id: string;
      readonly quantity: number;
      readonly unit_cost?: number;
    }[];
  }): Promise<ApiResult<{ readonly id: string }>> {
    return apiClient.post<{ readonly id: string }>("/api/v1/receipts", data, {
      errorPrefix: "Failed to post stock receipt",
    });
  },

  /** Lists active dish BOM recipes (UC-021). */
  async listRecipes(params?: {
    readonly menu_item_id?: string;
  }): Promise<ApiResult<readonly ApiRecipe[]>> {
    return apiClient.get<readonly ApiRecipe[]>("/api/v1/recipes", {
      params,
      errorPrefix: "Failed to list recipes",
    });
  },

  /** Publishes a new active BOM version for a menu item (UC-021). */
  async createRecipe(data: {
    readonly menu_item_id: string;
    readonly items: readonly {
      readonly ingredient_id: string;
      readonly quantity_per_unit: number;
      readonly unit: string;
    }[];
  }): Promise<ApiResult<ApiRecipe>> {
    return apiClient.post<ApiRecipe>("/api/v1/recipes", data, {
      errorPrefix: "Failed to save BOM recipe",
    });
  },

  /** Lists stocktake sessions (UC-025). */
  async listStocktakes(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiStocktake[]>> {
    return apiClient.get<readonly ApiStocktake[]>("/api/v1/stocktakes", {
      params,
      errorPrefix: "Failed to list stocktakes",
    });
  },

  /** Opens a branch stocktake and snapshots current stock balances (UC-023). */
  async createStocktake(data: {
    readonly branch_id: string;
    readonly summary?: string;
  }): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>("/api/v1/stocktakes", data, {
      errorPrefix: "Failed to create stocktake",
    });
  },

  /** Records physical counts for an open stocktake (UC-023). */
  async recordStocktakeCounts(
    id: string,
    data: {
      readonly counts: readonly {
        readonly ingredient_id: string;
        readonly counted_quantity: number;
        readonly manual_loss_quantity?: number;
      }[];
    },
  ): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/counts`,
      data,
      { errorPrefix: "Failed to record stocktake counts" },
    );
  },

  /** Closes an open stocktake and reconciles final inventory (UC-023). */
  async closeStocktake(
    id: string,
    data: { readonly summary?: string },
  ): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/close`,
      data,
      { errorPrefix: "Failed to close stocktake" },
    );
  },

  /** Pulls same-day inbound PO/receipt quantities into an open stocktake. */
  async pullStocktakeReceipts(id: string): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/pull-receipts`,
      {},
      { errorPrefix: "Failed to pull stocktake receipts" },
    );
  },

  /** Pulls same-day BOM sales + waste quantities into an open stocktake. */
  async pullStocktakeExports(id: string): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/pull-exports`,
      {},
      { errorPrefix: "Failed to pull stocktake exports" },
    );
  },

  /** Resets stocktake shrinkage variance to 0 with mandatory audit reason. */
  async resetStocktakeShrinkage(
    id: string,
    reason: string,
  ): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/reset-shrinkage`,
      { reason },
      { errorPrefix: "Failed to reset shrinkage" },
    );
  },

  /** Lists immutable shrinkage reset audit log entries for a stocktake. */
  async listStocktakeShrinkageAudits(
    id: string,
  ): Promise<ApiResult<readonly ApiShrinkageResetAudit[]>> {
    return apiClient.get<readonly ApiShrinkageResetAudit[]>(
      `/api/v1/stocktakes/${id}/shrinkage-audits`,
      { errorPrefix: "Failed to list shrinkage audits" },
    );
  },

  /** Gets branch monthly waste + stocktake VND shrinkage summary and audits. */
  async getMonthlyShrinkageSummary(
    branchId: string,
  ): Promise<ApiResult<ApiMonthlyShrinkageSummary>> {
    return apiClient.get<ApiMonthlyShrinkageSummary>(
      "/api/v1/stocktakes/shrinkage-summary",
      {
        params: { branch_id: branchId },
        errorPrefix: "Failed to load monthly shrinkage summary",
      },
    );
  },

  /** Resets branch monthly shrinkage meter (max once per calendar month). */
  async resetMonthlyShrinkage(
    branchId: string,
    reason: string,
  ): Promise<ApiResult<ApiMonthlyShrinkageSummary>> {
    return apiClient.post<ApiMonthlyShrinkageSummary>(
      "/api/v1/stocktakes/reset-monthly-shrinkage",
      { branch_id: branchId, reason },
      { errorPrefix: "Failed to reset monthly shrinkage" },
    );
  },

  /** Lists per-dish daily_stock_availability for a branch. */
  async listAvailability(params?: {
    readonly branch_id?: string;
    readonly shift_date?: string;
  }): Promise<ApiResult<readonly ApiDailyStockAvailability[]>> {
    return apiClient.get<readonly ApiDailyStockAvailability[]>(
      "/api/v1/availability",
      { params, errorPrefix: "Failed to list dish availability" },
    );
  },

  /** Refreshes daily_stock_availability across active recipes and syncs menu. */
  async refreshAvailability(data: {
    readonly branch_id: string;
    readonly shift_date?: string;
    readonly sync_menu?: boolean;
  }): Promise<ApiResult<readonly ApiDailyStockAvailability[]>> {
    return apiClient.post<readonly ApiDailyStockAvailability[]>(
      "/api/v1/availability/refresh",
      data,
      { errorPrefix: "Failed to refresh dish availability" },
    );
  },

  /** Creates a stock transfer (DRAFT) from MAIN to ZONE warehouse. */
  async createStockTransfer(data: {
    readonly document_no: string;
    readonly source_warehouse_id: string;
    readonly dest_warehouse_id: string;
    readonly lines: readonly {
      readonly ingredient_id: string;
      readonly lot_no: string;
      readonly expiry_date: string;
      readonly requested_qty: number;
      readonly unit: string;
    }[];
    readonly notes?: string;
  }): Promise<ApiResult<ApiStockTransfer>> {
    return apiClient.post<ApiStockTransfer>("/api/v1/stock-transfers", data, {
      errorPrefix: "Failed to create stock transfer",
    });
  },

  /** Completes a stock transfer (Ship + Receive). */
  async completeStockTransfer(
    id: string,
  ): Promise<ApiResult<ApiStockTransfer>> {
    return apiClient.post<ApiStockTransfer>(
      `/api/v1/stock-transfers/${id}/complete`,
      {},
      { errorPrefix: "Failed to complete stock transfer" },
    );
  },

  /** Confirms MAIN picking for a transfer (DRAFT -> IN_TRANSIT). */
  async shipStockTransfer(id: string): Promise<ApiResult<ApiStockTransfer>> {
    return apiClient.post<ApiStockTransfer>(
      `/api/v1/stock-transfers/${id}/ship`,
      {},
      { errorPrefix: "Failed to ship stock transfer" },
    );
  },

  /** Confirms ZONE receipt for a transfer (IN_TRANSIT -> RECEIVED). */
  async receiveStockTransfer(id: string): Promise<ApiResult<ApiStockTransfer>> {
    return apiClient.post<ApiStockTransfer>(
      `/api/v1/stock-transfers/${id}/receive`,
      {},
      { errorPrefix: "Failed to receive stock transfer" },
    );
  },

  /** Lists stock transfers with optional filters. */
  async listStockTransfers(params?: {
    readonly branch_id?: string;
    readonly transfer_status?: string;
    readonly limit?: number;
    readonly offset?: number;
  }): Promise<ApiResult<readonly ApiStockTransfer[]>> {
    return apiClient.get<readonly ApiStockTransfer[]>(
      "/api/v1/stock-transfers",
      {
        params,
        errorPrefix: "Failed to list stock transfers",
      },
    );
  },

  /** Gets a stock transfer by ID with all lines. */
  async getStockTransfer(id: string): Promise<ApiResult<ApiStockTransfer>> {
    return apiClient.get<ApiStockTransfer>(`/api/v1/stock-transfers/${id}`, {
      errorPrefix: "Failed to get stock transfer",
    });
  },

  /** Gets order traceability chain. */
  async getOrderTraceability(orderId: string): Promise<
    ApiResult<{
      readonly order_id: string;
      readonly trace_chain: readonly {
        readonly order_id: string;
        readonly trace_type: string;
        readonly ingredient_id: string;
        readonly ingredient_name: string | null;
        readonly warehouse_id: string;
        readonly warehouse_name: string | null;
        readonly quantity: number;
        readonly ledger_id: string;
        readonly ledger_created_at: string | null;
        readonly receipt_chain: readonly {
          readonly receipt_id: string | null;
          readonly receipt_document_no: string | null;
          readonly receipt_received_at: string | null;
          readonly lot_no: string;
          readonly expiry_date: string | null;
          readonly received_qty: number;
          readonly unit: string;
          readonly supplier_code: string | null;
          readonly supplier_name: string | null;
        }[];
      }[];
    }>
  > {
    return apiClient.get(`/api/v1/traceability/order/${orderId}`, {
      errorPrefix: "Failed to get order traceability",
    });
  },
};
