/**
 * Restaurant API module. Provides typed methods for restaurant, branch, table,
 * and session operations.
 */

import { apiClient, type ApiResult } from "./client";

/** Restaurant types */
export interface Restaurant {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateRestaurantRequest interface. */
export interface CreateRestaurantRequest {
  readonly name: string;
  readonly description: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
}

/** Describes the UpdateRestaurantRequest interface. */
export interface UpdateRestaurantRequest {
  readonly name?: string;
  readonly description?: string;
  readonly address?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly is_active?: boolean;
}

/** Branch types */
export interface Branch {
  readonly id: string;
  readonly restaurant_id: string;
  readonly name: string;
  readonly address: string;
  readonly phone: string;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateBranchRequest interface. */
export interface CreateBranchRequest {
  readonly restaurant_id: string;
  readonly name: string;
  readonly address: string;
  readonly phone: string;
}

/** Describes the UpdateBranchRequest interface. */
export interface UpdateBranchRequest {
  readonly name?: string;
  readonly address?: string;
  readonly phone?: string;
  readonly is_active?: boolean;
}

/** Category types */
export interface Category {
  readonly id: string;
  readonly restaurant_id: string;
  readonly name: string;
  readonly description: string;
  readonly display_order: number;
  readonly is_active: boolean;
}

/** Describes the CreateCategoryRequest interface. */
export interface CreateCategoryRequest {
  readonly restaurant_id: string;
  readonly name: string;
  readonly description: string;
  readonly display_order: number;
}

/** Describes the UpdateCategoryRequest interface. */
export interface UpdateCategoryRequest {
  readonly name?: string;
  readonly description?: string;
  readonly display_order?: number;
  readonly is_active?: boolean;
}

/** Menu Item types */
export interface MenuItem {
  readonly id: string;
  readonly category_id: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly image_url: string;
  readonly is_available: boolean;
  readonly preparation_time: number;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateMenuItemRequest interface. */
export interface CreateMenuItemRequest {
  readonly category_id: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly image_url: string;
  readonly preparation_time: number;
}

/** Describes the UpdateMenuItemRequest interface. */
export interface UpdateMenuItemRequest {
  readonly category_id?: string;
  readonly name?: string;
  readonly description?: string;
  readonly price?: number;
  readonly image_url?: string;
  readonly is_available?: boolean;
  readonly preparation_time?: number;
}

/** Table types */
export interface Table {
  readonly id: string;
  readonly branch_id: string;
  readonly table_number: string;
  readonly capacity: number;
  readonly status: "available" | "occupied" | "reserved" | "maintenance";
  readonly position_x: number;
  readonly position_y: number;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateTableRequest interface. */
export interface CreateTableRequest {
  readonly branch_id: string;
  readonly table_number: string;
  readonly capacity: number;
  readonly position_x: number;
  readonly position_y: number;
}

/** Describes the UpdateTableRequest interface. */
export interface UpdateTableRequest {
  readonly table_number?: string;
  readonly capacity?: number;
  readonly status?: "available" | "occupied" | "reserved" | "maintenance";
  readonly position_x?: number;
  readonly position_y?: number;
}

/** Table Session types */
export interface TableSession {
  readonly id: string;
  readonly table_id: string;
  readonly branch_id: string;
  readonly session_code: string;
  readonly status: "active" | "closed" | "expired";
  readonly opened_at: string;
  readonly closed_at: string | null;
  readonly customer_count: number;
}

/** Describes the CreateTableSessionRequest interface. */
export interface CreateTableSessionRequest {
  readonly table_id: string;
  readonly customer_count: number;
}

/** Describes the UpdateTableSessionRequest interface. */
export interface UpdateTableSessionRequest {
  readonly status?: "active" | "closed" | "expired";
  readonly customer_count?: number;
}

/** Restaurant API */
export const restaurantApi = {
  // Restaurants
  /** Handles listRestaurants. */
  async listRestaurants(params?: {
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Restaurant[]; total: number }>> {
    return apiClient.get<{ items: Restaurant[]; total: number }>(
      "/api/v1/restaurants",
      {
        params,
        errorPrefix: "Failed to list restaurants",
      },
    );
  },

  /** Handles getRestaurant. */
  async getRestaurant(id: string): Promise<ApiResult<Restaurant>> {
    return apiClient.get<Restaurant>(`/api/v1/restaurants/${id}`, {
      errorPrefix: "Failed to get restaurant",
    });
  },

  /** Handles createRestaurant. */
  async createRestaurant(
    data: CreateRestaurantRequest,
  ): Promise<ApiResult<Restaurant>> {
    return apiClient.post<Restaurant>("/api/v1/restaurants", data, {
      errorPrefix: "Failed to create restaurant",
    });
  },

  /** Handles updateRestaurant. */
  async updateRestaurant(
    id: string,
    data: UpdateRestaurantRequest,
  ): Promise<ApiResult<Restaurant>> {
    return apiClient.put<Restaurant>(`/api/v1/restaurants/${id}`, data, {
      errorPrefix: "Failed to update restaurant",
    });
  },

  /** Handles deleteRestaurant. */
  async deleteRestaurant(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/restaurants/${id}`, {
      errorPrefix: "Failed to delete restaurant",
    });
  },

  // Branches
  /** Handles listBranches. */
  async listBranches(params?: {
    restaurant_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Branch[]; total: number }>> {
    return apiClient.get<{ items: Branch[]; total: number }>(
      "/api/v1/branches",
      {
        params,
        errorPrefix: "Failed to list branches",
      },
    );
  },

  /** Handles getBranch. */
  async getBranch(id: string): Promise<ApiResult<Branch>> {
    return apiClient.get<Branch>(`/api/v1/branches/${id}`, {
      errorPrefix: "Failed to get branch",
    });
  },

  /** Handles createBranch. */
  async createBranch(data: CreateBranchRequest): Promise<ApiResult<Branch>> {
    return apiClient.post<Branch>("/api/v1/branches", data, {
      errorPrefix: "Failed to create branch",
    });
  },

  /** Handles updateBranch. */
  async updateBranch(
    id: string,
    data: UpdateBranchRequest,
  ): Promise<ApiResult<Branch>> {
    return apiClient.put<Branch>(`/api/v1/branches/${id}`, data, {
      errorPrefix: "Failed to update branch",
    });
  },

  /** Handles deleteBranch. */
  async deleteBranch(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/branches/${id}`, {
      errorPrefix: "Failed to delete branch",
    });
  },

  // Categories
  /** Handles listCategories. */
  async listCategories(params?: {
    restaurant_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Category[]; total: number }>> {
    return apiClient.get<{ items: Category[]; total: number }>(
      "/api/v1/categories",
      {
        params,
        errorPrefix: "Failed to list categories",
      },
    );
  },

  /** Handles getCategory. */
  async getCategory(id: string): Promise<ApiResult<Category>> {
    return apiClient.get<Category>(`/api/v1/categories/${id}`, {
      errorPrefix: "Failed to get category",
    });
  },

  /** Handles createCategory. */
  async createCategory(
    data: CreateCategoryRequest,
  ): Promise<ApiResult<Category>> {
    return apiClient.post<Category>("/api/v1/categories", data, {
      errorPrefix: "Failed to create category",
    });
  },

  /** Handles updateCategory. */
  async updateCategory(
    id: string,
    data: UpdateCategoryRequest,
  ): Promise<ApiResult<Category>> {
    return apiClient.put<Category>(`/api/v1/categories/${id}`, data, {
      errorPrefix: "Failed to update category",
    });
  },

  /** Handles deleteCategory. */
  async deleteCategory(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/categories/${id}`, {
      errorPrefix: "Failed to delete category",
    });
  },

  // Menu Items
  /** Handles listMenuItems. */
  async listMenuItems(params?: {
    category_id?: string;
    is_available?: boolean;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: MenuItem[]; total: number }>> {
    return apiClient.get<{ items: MenuItem[]; total: number }>(
      "/api/v1/menu-items",
      {
        params,
        errorPrefix: "Failed to list menu items",
      },
    );
  },

  /** Handles getMenuItem. */
  async getMenuItem(id: string): Promise<ApiResult<MenuItem>> {
    return apiClient.get<MenuItem>(`/api/v1/menu-items/${id}`, {
      errorPrefix: "Failed to get menu item",
    });
  },

  /** Handles createMenuItem. */
  async createMenuItem(
    data: CreateMenuItemRequest,
  ): Promise<ApiResult<MenuItem>> {
    return apiClient.post<MenuItem>("/api/v1/menu-items", data, {
      errorPrefix: "Failed to create menu item",
    });
  },

  /** Handles updateMenuItem. */
  async updateMenuItem(
    id: string,
    data: UpdateMenuItemRequest,
  ): Promise<ApiResult<MenuItem>> {
    return apiClient.put<MenuItem>(`/api/v1/menu-items/${id}`, data, {
      errorPrefix: "Failed to update menu item",
    });
  },

  /** Handles deleteMenuItem. */
  async deleteMenuItem(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/menu-items/${id}`, {
      errorPrefix: "Failed to delete menu item",
    });
  },

  // Tables
  /** Handles listTables. */
  async listTables(params?: {
    branch_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Table[]; total: number }>> {
    return apiClient.get<{ items: Table[]; total: number }>("/api/v1/tables", {
      params,
      errorPrefix: "Failed to list tables",
    });
  },

  /** Handles getTable. */
  async getTable(id: string): Promise<ApiResult<Table>> {
    return apiClient.get<Table>(`/api/v1/tables/${id}`, {
      errorPrefix: "Failed to get table",
    });
  },

  /** Handles createTable. */
  async createTable(data: CreateTableRequest): Promise<ApiResult<Table>> {
    return apiClient.post<Table>("/api/v1/tables", data, {
      errorPrefix: "Failed to create table",
    });
  },

  /** Handles updateTable. */
  async updateTable(
    id: string,
    data: UpdateTableRequest,
  ): Promise<ApiResult<Table>> {
    return apiClient.put<Table>(`/api/v1/tables/${id}`, data, {
      errorPrefix: "Failed to update table",
    });
  },

  /** Handles deleteTable. */
  async deleteTable(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/tables/${id}`, {
      errorPrefix: "Failed to delete table",
    });
  },

  // Table Sessions
  /** Handles listTableSessions. */
  async listTableSessions(params?: {
    branch_id?: string;
    table_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: TableSession[]; total: number }>> {
    return apiClient.get<{ items: TableSession[]; total: number }>(
      "/api/v1/table-sessions",
      {
        params,
        errorPrefix: "Failed to list table sessions",
      },
    );
  },

  /** Handles getTableSession. */
  async getTableSession(id: string): Promise<ApiResult<TableSession>> {
    return apiClient.get<TableSession>(`/api/v1/table-sessions/${id}`, {
      errorPrefix: "Failed to get table session",
    });
  },

  /** Handles createTableSession. */
  async createTableSession(
    data: CreateTableSessionRequest,
  ): Promise<ApiResult<TableSession>> {
    return apiClient.post<TableSession>("/api/v1/table-sessions", data, {
      errorPrefix: "Failed to create table session",
    });
  },

  /** Handles updateTableSession. */
  async updateTableSession(
    id: string,
    data: UpdateTableSessionRequest,
  ): Promise<ApiResult<TableSession>> {
    return apiClient.put<TableSession>(`/api/v1/table-sessions/${id}`, data, {
      errorPrefix: "Failed to update table session",
    });
  },

  /** Handles deleteTableSession. */
  async deleteTableSession(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/table-sessions/${id}`, {
      errorPrefix: "Failed to delete table session",
    });
  },
};
