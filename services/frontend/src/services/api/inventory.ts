/**
 * Inventory API module. Provides typed methods for inventory, ingredients,
 * warehouses, recipes, and stock operations.
 */

import { apiClient, type ApiResult } from "./client";

/** Warehouse types */
/** Warehouse entity from the API. */
export interface Warehouse {
  readonly id: string;
  readonly branch_id: string;
  readonly name: string;
  readonly address: string;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating a warehouse. */
export interface CreateWarehouseRequest {
  readonly branch_id: string;
  readonly name: string;
  readonly address: string;
}

/** Request payload for updating a warehouse. */
export interface UpdateWarehouseRequest {
  readonly name?: string;
  readonly address?: string;
  readonly is_active?: boolean;
}

/** Ingredient types */
/** Ingredient entity from the API. */
export interface Ingredient {
  readonly id: string;
  readonly warehouse_id: string;
  readonly name: string;
  readonly unit: string;
  readonly category: string;
  readonly min_stock_level: number;
  readonly max_stock_level: number;
  readonly cost_per_unit: number;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating an ingredient. */
export interface CreateIngredientRequest {
  readonly warehouse_id: string;
  readonly name: string;
  readonly unit: string;
  readonly category: string;
  readonly min_stock_level: number;
  readonly max_stock_level: number;
  readonly cost_per_unit: number;
}

/** Request payload for updating an ingredient. */
export interface UpdateIngredientRequest {
  readonly warehouse_id?: string;
  readonly name?: string;
  readonly unit?: string;
  readonly category?: string;
  readonly min_stock_level?: number;
  readonly max_stock_level?: number;
  readonly cost_per_unit?: number;
  readonly is_active?: boolean;
}

/** Inventory types */
/** Inventory entity from the API. */
export interface Inventory {
  readonly id: string;
  readonly ingredient_id: string;
  readonly warehouse_id: string;
  readonly quantity: number;
  readonly reserved_quantity: number;
  readonly available_quantity: number;
  readonly last_stocktake_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating an inventory record. */
export interface CreateInventoryRequest {
  readonly ingredient_id: string;
  readonly warehouse_id: string;
  readonly quantity: number;
}

/** Request payload for updating an inventory record. */
export interface UpdateInventoryRequest {
  readonly quantity?: number;
  readonly reserved_quantity?: number;
}

/** Recipe entity from the API. */
export interface Recipe {
  readonly id: string;
  readonly menu_item_id: string;
  readonly ingredient_id: string;
  readonly quantity: number;
  readonly unit: string;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating a recipe. */
export interface CreateRecipeRequest {
  readonly menu_item_id: string;
  readonly ingredient_id: string;
  readonly quantity: number;
  readonly unit: string;
}

/** Request payload for updating a recipe. */
export interface UpdateRecipeRequest {
  readonly quantity?: number;
  readonly unit?: string;
}

/** Stock receipt entity from the API. */
export interface StockReceipt {
  readonly id: string;
  readonly warehouse_id: string;
  readonly supplier_name: string;
  readonly receipt_date: string;
  readonly total_amount: number;
  readonly status: "pending" | "completed" | "cancelled";
  readonly notes: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating a stock receipt. */
export interface CreateStockReceiptRequest {
  readonly warehouse_id: string;
  readonly supplier_name: string;
  readonly receipt_date: string;
  readonly total_amount: number;
  readonly notes?: string;
}

/** Request payload for updating a stock receipt. */
export interface UpdateStockReceiptRequest {
  readonly status?: "pending" | "completed" | "cancelled";
  readonly notes?: string;
}

/** Stock Issue types */
/** Stock issue entity from the API. */
export interface StockIssue {
  readonly id: string;
  readonly warehouse_id: string;
  readonly issue_date: string;
  readonly total_amount: number;
  readonly status: "pending" | "completed" | "cancelled";
  readonly notes: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating a stock issue. */
export interface CreateStockIssueRequest {
  readonly warehouse_id: string;
  readonly issue_date: string;
  readonly total_amount: number;
  readonly notes?: string;
}

/** Request payload for updating a stock issue. */
export interface UpdateStockIssueRequest {
  readonly status?: "pending" | "completed" | "cancelled";
  readonly notes?: string;
}

/** Stocktake types */
/** Stocktake entity from the API. */
export interface Stocktake {
  readonly id: string;
  readonly warehouse_id: string;
  readonly stocktake_date: string;
  readonly status: "pending" | "in_progress" | "completed" | "cancelled";
  readonly notes: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Request payload for creating a stocktake. */
export interface CreateStocktakeRequest {
  readonly warehouse_id: string;
  readonly stocktake_date: string;
  readonly notes?: string;
}

/** Request payload for updating a stocktake. */
export interface UpdateStocktakeRequest {
  readonly status?: "pending" | "in_progress" | "completed" | "cancelled";
  readonly notes?: string;
}

/** Stock Adjustment types */
export interface StockAdjustment {
  readonly id: string;
  readonly warehouse_id: string;
  readonly ingredient_id: string;
  readonly adjustment_type: "increase" | "decrease";
  readonly quantity: number;
  readonly reason: string;
  readonly created_at: string;
}

/** Describes the CreateStockAdjustmentRequest interface. */
export interface CreateStockAdjustmentRequest {
  readonly warehouse_id: string;
  readonly ingredient_id: string;
  readonly adjustment_type: "increase" | "decrease";
  readonly quantity: number;
  readonly reason: string;
}

/** Inventory Ledger types */
export interface InventoryLedgerEntry {
  readonly id: string;
  readonly ingredient_id: string;
  readonly warehouse_id: string;
  readonly transaction_type:
    "receipt" | "issue" | "adjustment" | "stocktake" | "transfer";
  readonly quantity: number;
  readonly unit_cost: number;
  readonly reference_id: string | null;
  readonly reference_type: string | null;
  readonly created_at: string;
}

/** Hold types */
export interface Hold {
  readonly id: string;
  readonly ingredient_id: string;
  readonly warehouse_id: string;
  readonly quantity: number;
  readonly reference_id: string;
  readonly reference_type: string;
  readonly expires_at: string;
  readonly created_at: string;
}

/** Describes the CreateHoldRequest interface. */
export interface CreateHoldRequest {
  readonly ingredient_id: string;
  readonly warehouse_id: string;
  readonly quantity: number;
  readonly reference_id: string;
  readonly reference_type: string;
  readonly expires_at: string;
}

/** Describes the UpdateHoldRequest interface. */
export interface UpdateHoldRequest {
  readonly quantity?: number;
  readonly expires_at?: string;
}

/** Inventory API */
export const inventoryApi = {
  // Warehouses
  /** Handles listWarehouses. */
  async listWarehouses(params?: {
    branch_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Warehouse[]; total: number }>> {
    return apiClient.get<{ items: Warehouse[]; total: number }>(
      "/api/v1/warehouses",
      {
        params,
        errorPrefix: "Failed to list warehouses",
      },
    );
  },

  /** Handles getWarehouse. */
  async getWarehouse(id: string): Promise<ApiResult<Warehouse>> {
    return apiClient.get<Warehouse>(`/api/v1/warehouses/${id}`, {
      errorPrefix: "Failed to get warehouse",
    });
  },

  /** Handles createWarehouse. */
  async createWarehouse(
    data: CreateWarehouseRequest,
  ): Promise<ApiResult<Warehouse>> {
    return apiClient.post<Warehouse>("/api/v1/warehouses", data, {
      errorPrefix: "Failed to create warehouse",
    });
  },

  /** Handles updateWarehouse. */
  async updateWarehouse(
    id: string,
    data: UpdateWarehouseRequest,
  ): Promise<ApiResult<Warehouse>> {
    return apiClient.put<Warehouse>(`/api/v1/warehouses/${id}`, data, {
      errorPrefix: "Failed to update warehouse",
    });
  },

  /** Handles deleteWarehouse. */
  async deleteWarehouse(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/warehouses/${id}`, {
      errorPrefix: "Failed to delete warehouse",
    });
  },

  // Ingredients
  /** Handles listIngredients. */
  async listIngredients(params?: {
    warehouse_id?: string;
    category?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Ingredient[]; total: number }>> {
    return apiClient.get<{ items: Ingredient[]; total: number }>(
      "/api/v1/ingredients",
      {
        params,
        errorPrefix: "Failed to list ingredients",
      },
    );
  },

  /** Handles getIngredient. */
  async getIngredient(id: string): Promise<ApiResult<Ingredient>> {
    return apiClient.get<Ingredient>(`/api/v1/ingredients/${id}`, {
      errorPrefix: "Failed to get ingredient",
    });
  },

  /** Handles createIngredient. */
  async createIngredient(
    data: CreateIngredientRequest,
  ): Promise<ApiResult<Ingredient>> {
    return apiClient.post<Ingredient>("/api/v1/ingredients", data, {
      errorPrefix: "Failed to create ingredient",
    });
  },

  /** Handles updateIngredient. */
  async updateIngredient(
    id: string,
    data: UpdateIngredientRequest,
  ): Promise<ApiResult<Ingredient>> {
    return apiClient.put<Ingredient>(`/api/v1/ingredients/${id}`, data, {
      errorPrefix: "Failed to update ingredient",
    });
  },

  /** Handles deleteIngredient. */
  async deleteIngredient(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/ingredients/${id}`, {
      errorPrefix: "Failed to delete ingredient",
    });
  },

  // Inventory
  /** Handles listInventory. */
  async listInventory(params?: {
    warehouse_id?: string;
    ingredient_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Inventory[]; total: number }>> {
    return apiClient.get<{ items: Inventory[]; total: number }>(
      "/api/v1/inventories",
      {
        params,
        errorPrefix: "Failed to list inventory",
      },
    );
  },

  /** Handles getInventory. */
  async getInventory(id: string): Promise<ApiResult<Inventory>> {
    return apiClient.get<Inventory>(`/api/v1/inventories/${id}`, {
      errorPrefix: "Failed to get inventory",
    });
  },

  /** Handles createInventory. */
  async createInventory(
    data: CreateInventoryRequest,
  ): Promise<ApiResult<Inventory>> {
    return apiClient.post<Inventory>("/api/v1/inventories", data, {
      errorPrefix: "Failed to create inventory",
    });
  },

  /** Handles updateInventory. */
  async updateInventory(
    id: string,
    data: UpdateInventoryRequest,
  ): Promise<ApiResult<Inventory>> {
    return apiClient.put<Inventory>(`/api/v1/inventories/${id}`, data, {
      errorPrefix: "Failed to update inventory",
    });
  },

  /** Handles deleteInventory. */
  async deleteInventory(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/inventories/${id}`, {
      errorPrefix: "Failed to delete inventory",
    });
  },

  // Recipes
  /** Handles listRecipes. */
  async listRecipes(params?: {
    menu_item_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Recipe[]; total: number }>> {
    return apiClient.get<{ items: Recipe[]; total: number }>(
      "/api/v1/recipes",
      {
        params,
        errorPrefix: "Failed to list recipes",
      },
    );
  },

  /** Handles getRecipe. */
  async getRecipe(id: string): Promise<ApiResult<Recipe>> {
    return apiClient.get<Recipe>(`/api/v1/recipes/${id}`, {
      errorPrefix: "Failed to get recipe",
    });
  },

  /** Handles createRecipe. */
  async createRecipe(data: CreateRecipeRequest): Promise<ApiResult<Recipe>> {
    return apiClient.post<Recipe>("/api/v1/recipes", data, {
      errorPrefix: "Failed to create recipe",
    });
  },

  /** Handles updateRecipe. */
  async updateRecipe(
    id: string,
    data: UpdateRecipeRequest,
  ): Promise<ApiResult<Recipe>> {
    return apiClient.put<Recipe>(`/api/v1/recipes/${id}`, data, {
      errorPrefix: "Failed to update recipe",
    });
  },

  /** Handles deleteRecipe. */
  async deleteRecipe(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/recipes/${id}`, {
      errorPrefix: "Failed to delete recipe",
    });
  },

  // Stock Receipts
  /** Handles listStockReceipts. */
  async listStockReceipts(params?: {
    warehouse_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: StockReceipt[]; total: number }>> {
    return apiClient.get<{ items: StockReceipt[]; total: number }>(
      "/api/v1/stock-receipts",
      {
        params,
        errorPrefix: "Failed to list stock receipts",
      },
    );
  },

  /** Handles getStockReceipt. */
  async getStockReceipt(id: string): Promise<ApiResult<StockReceipt>> {
    return apiClient.get<StockReceipt>(`/api/v1/stock-receipts/${id}`, {
      errorPrefix: "Failed to get stock receipt",
    });
  },

  /** Handles createStockReceipt. */
  async createStockReceipt(
    data: CreateStockReceiptRequest,
  ): Promise<ApiResult<StockReceipt>> {
    return apiClient.post<StockReceipt>("/api/v1/stock-receipts", data, {
      errorPrefix: "Failed to create stock receipt",
    });
  },

  /** Handles updateStockReceipt. */
  async updateStockReceipt(
    id: string,
    data: UpdateStockReceiptRequest,
  ): Promise<ApiResult<StockReceipt>> {
    return apiClient.put<StockReceipt>(`/api/v1/stock-receipts/${id}`, data, {
      errorPrefix: "Failed to update stock receipt",
    });
  },

  /** Handles deleteStockReceipt. */
  async deleteStockReceipt(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/stock-receipts/${id}`, {
      errorPrefix: "Failed to delete stock receipt",
    });
  },

  // Stock Issues
  /** Handles listStockIssues. */
  async listStockIssues(params?: {
    warehouse_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: StockIssue[]; total: number }>> {
    return apiClient.get<{ items: StockIssue[]; total: number }>(
      "/api/v1/stock-issues",
      {
        params,
        errorPrefix: "Failed to list stock issues",
      },
    );
  },

  /** Handles getStockIssue. */
  async getStockIssue(id: string): Promise<ApiResult<StockIssue>> {
    return apiClient.get<StockIssue>(`/api/v1/stock-issues/${id}`, {
      errorPrefix: "Failed to get stock issue",
    });
  },

  /** Handles createStockIssue. */
  async createStockIssue(
    data: CreateStockIssueRequest,
  ): Promise<ApiResult<StockIssue>> {
    return apiClient.post<StockIssue>("/api/v1/stock-issues", data, {
      errorPrefix: "Failed to create stock issue",
    });
  },

  /** Handles updateStockIssue. */
  async updateStockIssue(
    id: string,
    data: UpdateStockIssueRequest,
  ): Promise<ApiResult<StockIssue>> {
    return apiClient.put<StockIssue>(`/api/v1/stock-issues/${id}`, data, {
      errorPrefix: "Failed to update stock issue",
    });
  },

  /** Handles deleteStockIssue. */
  async deleteStockIssue(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/stock-issues/${id}`, {
      errorPrefix: "Failed to delete stock issue",
    });
  },

  // Stocktakes
  /** Handles listStocktakes. */
  async listStocktakes(params?: {
    warehouse_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Stocktake[]; total: number }>> {
    return apiClient.get<{ items: Stocktake[]; total: number }>(
      "/api/v1/stocktakes",
      {
        params,
        errorPrefix: "Failed to list stocktakes",
      },
    );
  },

  /** Handles getStocktake. */
  async getStocktake(id: string): Promise<ApiResult<Stocktake>> {
    return apiClient.get<Stocktake>(`/api/v1/stocktakes/${id}`, {
      errorPrefix: "Failed to get stocktake",
    });
  },

  /** Handles createStocktake. */
  async createStocktake(
    data: CreateStocktakeRequest,
  ): Promise<ApiResult<Stocktake>> {
    return apiClient.post<Stocktake>("/api/v1/stocktakes", data, {
      errorPrefix: "Failed to create stocktake",
    });
  },

  /** Handles updateStocktake. */
  async updateStocktake(
    id: string,
    data: UpdateStocktakeRequest,
  ): Promise<ApiResult<Stocktake>> {
    return apiClient.put<Stocktake>(`/api/v1/stocktakes/${id}`, data, {
      errorPrefix: "Failed to update stocktake",
    });
  },

  /** Handles deleteStocktake. */
  async deleteStocktake(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/stocktakes/${id}`, {
      errorPrefix: "Failed to delete stocktake",
    });
  },

  // Stock Adjustments
  /** Handles listStockAdjustments. */
  async listStockAdjustments(params?: {
    warehouse_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: StockAdjustment[]; total: number }>> {
    return apiClient.get<{ items: StockAdjustment[]; total: number }>(
      "/api/v1/stock-adjustments",
      {
        params,
        errorPrefix: "Failed to list stock adjustments",
      },
    );
  },

  /** Handles getStockAdjustment. */
  async getStockAdjustment(id: string): Promise<ApiResult<StockAdjustment>> {
    return apiClient.get<StockAdjustment>(`/api/v1/stock-adjustments/${id}`, {
      errorPrefix: "Failed to get stock adjustment",
    });
  },

  /** Handles createStockAdjustment. */
  async createStockAdjustment(
    data: CreateStockAdjustmentRequest,
  ): Promise<ApiResult<StockAdjustment>> {
    return apiClient.post<StockAdjustment>("/api/v1/stock-adjustments", data, {
      errorPrefix: "Failed to create stock adjustment",
    });
  },

  /** Handles updateStockAdjustment. */
  async updateStockAdjustment(
    id: string,
    data: Partial<StockAdjustment>,
  ): Promise<ApiResult<StockAdjustment>> {
    return apiClient.put<StockAdjustment>(`/api/v1/stock-adjustments/${id}`, data, {
      errorPrefix: "Failed to update stock adjustment",
    });
  },

  /** Handles deleteStockAdjustment. */
  async deleteStockAdjustment(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/stock-adjustments/${id}`, {
      errorPrefix: "Failed to delete stock adjustment",
    });
  },

  // Inventory Ledger
  /** Handles listInventoryLedger. */
  async listInventoryLedger(params?: {
    ingredient_id?: string;
    warehouse_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: InventoryLedgerEntry[]; total: number }>> {
    return apiClient.get<{ items: InventoryLedgerEntry[]; total: number }>(
      "/api/v1/inventory-ledger",
      {
        params,
        errorPrefix: "Failed to list inventory ledger",
      },
    );
  },

  /** Handles getInventoryLedgerEntry. */
  async getInventoryLedgerEntry(
    id: string,
  ): Promise<ApiResult<InventoryLedgerEntry>> {
    return apiClient.get<InventoryLedgerEntry>(`/api/v1/inventory-ledger/${id}`, {
      errorPrefix: "Failed to get inventory ledger entry",
    });
  },

  // Holds
  /** Handles listHolds. */
  async listHolds(params?: {
    ingredient_id?: string;
    warehouse_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Hold[]; total: number }>> {
    return apiClient.get<{ items: Hold[]; total: number }>("/api/v1/holds", {
      params,
      errorPrefix: "Failed to list holds",
    });
  },

  /** Handles getHold. */
  async getHold(id: string): Promise<ApiResult<Hold>> {
    return apiClient.get<Hold>(`/api/v1/holds/${id}`, {
      errorPrefix: "Failed to get hold",
    });
  },

  /** Handles createHold. */
  async createHold(data: CreateHoldRequest): Promise<ApiResult<Hold>> {
    return apiClient.post<Hold>("/api/v1/holds", data, {
      errorPrefix: "Failed to create hold",
    });
  },

  /** Handles updateHold. */
  async updateHold(
    id: string,
    data: UpdateHoldRequest,
  ): Promise<ApiResult<Hold>> {
    return apiClient.put<Hold>(`/api/v1/holds/${id}`, data, {
      errorPrefix: "Failed to update hold",
    });
  },

  /** Deletes a hold record. */
  async deleteHold(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/holds/${id}`, {
      errorPrefix: "Failed to delete hold",
    });
  },
};
