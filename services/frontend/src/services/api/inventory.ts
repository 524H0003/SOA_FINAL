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
  /** Storage type e.g. COLD / DRY. */
  readonly storage_type?: string | null;
}

/** Ingredient returned by /api/v1/ingredients. */
export interface ApiIngredient {
  /** Ingredient UUID. */
  readonly id: string;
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
  /** Primary expiry date YYYY-MM-DD. */
  readonly primary_expiry_date?: string | null;
}

/** Stock balance row returned by /api/v1/stock. */
export interface ApiStockBalance {
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Warehouse UUID. */
  readonly warehouse_id: string;
  /** Physical quantity on hand. */
  readonly physical_qty: number | string;
  /** Active reserved quantity. */
  readonly reserved_qty: number | string;
  /** Available sellable quantity. */
  readonly available_qty: number | string;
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
  /** Status e.g. OPEN, FINALIZED. */
  readonly status: string;
  /** Creation timestamp. */
  readonly created_at: string;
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
    readonly storage_type: string;
  }): Promise<ApiResult<ApiWarehouse>> {
    return apiClient.post<ApiWarehouse>("/api/v1/warehouses", data, {
      errorPrefix: "Failed to create warehouse",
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
    readonly warehouse_id?: string;
    readonly name: string;
    readonly category: string;
    readonly unit: string;
    readonly min_stock_level: number;
    readonly opening_quantity?: number;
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

  /** Lists live warehouse stock balances (UC-020). */
  async listStock(params?: {
    readonly warehouse_id?: string;
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiStockBalance[]>> {
    return apiClient.get<readonly ApiStockBalance[]>("/api/v1/stock", {
      params,
      errorPrefix: "Failed to list stock",
    });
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
    return apiClient.post<{ readonly id: string }>(
      "/api/v1/receipts",
      data,
      { errorPrefix: "Failed to post stock receipt" },
    );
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
    readonly warehouse_id?: string;
  }): Promise<ApiResult<readonly ApiStocktake[]>> {
    return apiClient.get<readonly ApiStocktake[]>("/api/v1/stocktakes", {
      params,
      errorPrefix: "Failed to list stocktakes",
    });
  },

  /** Creates a stocktake count session (UC-025). */
  async createStocktake(data: {
    readonly warehouse_id: string;
    readonly notes?: string;
    readonly items: readonly {
      readonly ingredient_id: string;
      readonly actual_quantity: number;
    }[];
  }): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>("/api/v1/stocktakes", data, {
      errorPrefix: "Failed to create stocktake",
    });
  },

  /** Finalizes a stocktake session (UC-025). */
  async finalizeStocktake(id: string): Promise<ApiResult<ApiStocktake>> {
    return apiClient.post<ApiStocktake>(
      `/api/v1/stocktakes/${id}/finalize`,
      {},
      { errorPrefix: "Failed to finalize stocktake" },
    );
  },
};
