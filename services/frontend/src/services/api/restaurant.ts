/**
 * Restaurant Service API module aligned with Phase 2 endpoints: branches,
 * categories, menu items, modifiers, tables, table sessions, service calls,
 * customer reviews, and tax configs.
 */

import { apiClient, type ApiResult } from "./client";

/** Restaurant branch returned by GET /api/v1/branches. */
export interface ApiBranch {
  /** Branch UUID. */
  readonly id: string;
  /** Parent restaurant UUID. */
  readonly restaurant_id: string;
  /** Branch display name. */
  readonly name: string;
  /** Street address. */
  readonly address: string;
  /** Contact phone number. */
  readonly phone?: string | null;
  /** Active operational status. */
  readonly is_active: boolean;
}

/** Dish modifier option returned with menu items. */
export interface ApiMenuItemModifier {
  /** Modifier UUID. */
  readonly id: string;
  /** Display name e.g. Large Pot. */
  readonly name: string;
  /** BOM multiplier. */
  readonly quantity_factor: number | string;
  /** Extra VND price delta. */
  readonly price_delta: number | string;
  /** Active status. */
  readonly is_active: boolean;
}

/** Menu item returned by GET /api/v1/menu-items. */
export interface ApiMenuItem {
  /** Menu item UUID. */
  readonly id: string;
  /** Category UUID. */
  readonly category_id?: string | null;
  /** Category display name. */
  readonly category_name?: string | null;
  /** Kitchen station e.g. HOT_POT, COLD_PREP, BAR. */
  readonly station: string;
  /** Dish display name. */
  readonly name: string;
  /** Description. */
  readonly description?: string | null;
  /** Base price in VND. */
  readonly price: number | string;
  /** Image URL. */
  readonly image_url?: string | null;
  /** Merchandising badge e.g. HOT, NEW, BEST_SELLER. */
  readonly badge?: string | null;
  /** Availability boolean. */
  readonly is_available: boolean;
  /** State string e.g. AVAILABLE / UNAVAILABLE. */
  readonly state?: string;
  /** Dish modifiers. */
  readonly modifiers?: readonly ApiMenuItemModifier[];
}

/** Dining table returned by GET /api/v1/tables. */
export interface ApiTable {
  /** Table UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Table display number e.g. B01. */
  readonly table_number: string;
  /** Seating zone e.g. Tầng 1. */
  readonly area_name?: string | null;
  /** Seating capacity. */
  readonly capacity: number;
  /** Status string e.g. AVAILABLE, OCCUPIED. */
  readonly status: string;
}

/** Active or closed table session returned by /api/v1/table-sessions. */
export interface ApiTableSession {
  /** Session UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Table UUID. */
  readonly table_id: string;
  /** Anti-IDOR opaque QR token. */
  readonly qr_token: string;
  /** Session status OPEN / CLOSED. */
  readonly status: string;
  /** Opening timestamp. */
  readonly opened_at: string;
  /** Closing timestamp or null. */
  readonly closed_at?: string | null;
}

/** Customer service call returned by /api/v1/service-calls. */
export interface ApiServiceCall {
  /** Service call UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Table UUID. */
  readonly table_id?: string | null;
  /** Table display number. */
  readonly table_number?: string | null;
  /** Request description. */
  readonly request_type: string;
  /** Backend resolution flag returned by GET /api/v1/service-calls. */
  readonly resolved?: boolean;
  /** Legacy status OPEN / RESOLVED used by create/resolve responses. */
  readonly status?: string;
  /** Creation timestamp. */
  readonly created_at: string;
}

/** Customer review returned by /api/v1/reviews. */
export interface ApiCustomerReview {
  /** Review UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Table number. */
  readonly table_number?: string | null;
  /** Customer display name. */
  readonly customer_name?: string | null;
  /** Customer contact phone. */
  readonly customer_phone?: string | null;
  /** Star rating 1..5. */
  readonly rating: number;
  /** Topic tag. */
  readonly topic?: string | null;
  /** Comment text. */
  readonly comment?: string | null;
  /** Creation timestamp. */
  readonly created_at: string;
}

/** Storefront banner slide (snake_case wire format). */
export interface ApiPortalSlide {
  readonly title: string;
  readonly subtitle: string;
  readonly badge_text: string;
  readonly image_url: string;
}

/** Customer home storefront configuration. */
export interface ApiPortalConfig {
  readonly slides: readonly ApiPortalSlide[];
  readonly announcement_active: boolean;
  readonly announcement_text: string;
}

/** Restaurant Service HTTP API adapter. */
export const restaurantApi = {
  /** Lists active and managed branches. */
  async listBranches(): Promise<ApiResult<readonly ApiBranch[]>> {
    return apiClient.get<readonly ApiBranch[]>("/api/v1/branches", {
      errorPrefix: "Failed to list branches",
    });
  },

  /** Creates a new branch. */
  async createBranch(data: {
    readonly restaurant_id: string;
    readonly name: string;
    readonly address: string;
    readonly phone?: string;
  }): Promise<ApiResult<ApiBranch>> {
    return apiClient.post<ApiBranch>("/api/v1/branches", data, {
      errorPrefix: "Failed to create branch",
    });
  },

  /** Updates branch fields or active flag. */
  async updateBranch(
    id: string,
    data: { readonly is_active?: boolean; readonly name?: string },
  ): Promise<ApiResult<ApiBranch>> {
    return apiClient.patch<ApiBranch>(`/api/v1/branches/${id}`, data, {
      errorPrefix: "Failed to update branch",
    });
  },

  /** Soft-deletes a branch. */
  async deleteBranch(id: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/branches/${id}`, {
      errorPrefix: "Failed to delete branch",
    });
  },

  /** Lists menu items for a branch or chain-wide. */
  async listMenuItems(params?: {
    readonly branch_id?: string;
    readonly q?: string;
  }): Promise<ApiResult<readonly ApiMenuItem[]>> {
    return apiClient.get<readonly ApiMenuItem[]>("/api/v1/menu-items", {
      params,
      errorPrefix: "Failed to list menu items",
    });
  },

  /** Fetches a single menu item with modifiers. */
  async getMenuItem(id: string): Promise<ApiResult<ApiMenuItem>> {
    return apiClient.get<ApiMenuItem>(`/api/v1/menu-items/${id}`, {
      errorPrefix: "Failed to get menu item",
    });
  },

  /** Lists menu categories. */
  async listCategories(): Promise<
    ApiResult<readonly { readonly id: string; readonly name: string }[]>
  > {
    return apiClient.get<
      readonly { readonly id: string; readonly name: string }[]
    >("/api/v1/categories", {
      errorPrefix: "Failed to list categories",
    });
  },

  /** Creates a menu item. */
  async createMenuItem(data: {
    readonly category_id: string;
    readonly name: string;
    readonly description?: string;
    readonly price: number;
    readonly station: string;
    readonly image_url?: string;
    readonly badge?: string | null;
    readonly recipe_steps?: readonly string[];
    readonly modifiers?: readonly {
      readonly name: string;
      readonly quantity_factor: number;
      readonly price_delta: number;
      readonly is_active: boolean;
    }[];
  }): Promise<ApiResult<ApiMenuItem>> {
    return apiClient.post<ApiMenuItem>("/api/v1/menu-items", data, {
      errorPrefix: "Failed to create menu item",
    });
  },

  /** Updates a menu item or toggles availability. */
  async updateMenuItem(
    id: string,
    data: {
      readonly name?: string;
      readonly description?: string;
      readonly price?: number;
      readonly station?: string;
      readonly image_url?: string;
      readonly badge?: string | null;
      readonly is_available?: boolean;
      readonly recipe_steps?: readonly string[];
      readonly modifiers?: readonly {
        readonly name: string;
        readonly quantity_factor: number;
        readonly price_delta: number;
        readonly is_active: boolean;
      }[];
    },
  ): Promise<ApiResult<ApiMenuItem>> {
    return apiClient.patch<ApiMenuItem>(`/api/v1/menu-items/${id}`, data, {
      errorPrefix: "Failed to update menu item",
    });
  },

  /** Soft-deletes a menu item. */
  async deleteMenuItem(id: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/menu-items/${id}`, {
      errorPrefix: "Failed to delete menu item",
    });
  },

  /** Lists tables filtered by branch. */
  async listTables(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiTable[]>> {
    return apiClient.get<readonly ApiTable[]>("/api/v1/tables", {
      params,
      errorPrefix: "Failed to list tables",
    });
  },

  /** Fetches a single table by UUID. */
  async getTable(id: string): Promise<ApiResult<ApiTable>> {
    return apiClient.get<ApiTable>(`/api/v1/tables/${id}`, {
      errorPrefix: "Failed to get table",
    });
  },

  /** Creates a dining table. */
  async createTable(data: {
    readonly branch_id: string;
    readonly table_number: string;
    readonly area_name?: string;
    readonly capacity: number;
  }): Promise<ApiResult<ApiTable>> {
    return apiClient.post<ApiTable>("/api/v1/tables", data, {
      errorPrefix: "Failed to create table",
    });
  },

  /** Updates table metadata or status. */
  async updateTable(
    id: string,
    data: {
      readonly table_number?: string;
      readonly area_name?: string;
      readonly capacity?: number;
      readonly status?: string;
    },
  ): Promise<ApiResult<ApiTable>> {
    return apiClient.patch<ApiTable>(`/api/v1/tables/${id}`, data, {
      errorPrefix: "Failed to update table",
    });
  },

  /** Soft-deletes a dining table. */
  async deleteTable(id: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/tables/${id}`, {
      errorPrefix: "Failed to delete table",
    });
  },

  /** Lists table sessions or resolves a public QR token. */
  async listTableSessions(params?: {
    readonly branch_id?: string;
    readonly table_id?: string;
    readonly status?: string;
    readonly qr_token?: string;
  }): Promise<ApiResult<readonly ApiTableSession[]>> {
    return apiClient.get<readonly ApiTableSession[]>("/api/v1/table-sessions", {
      params,
      errorPrefix: "Failed to list table sessions",
    });
  },

  /** Opens a table session and returns its anti-IDOR QR token (UC-010). */
  async openTableSession(data: {
    readonly table_id: string;
    readonly branch_id: string;
  }): Promise<ApiResult<ApiTableSession>> {
    return apiClient.post<ApiTableSession>(
      "/api/v1/table-sessions/open",
      data,
      {
        errorPrefix: "Failed to open table session",
      },
    );
  },

  /** Closes a settled table session (UC-011). */
  async closeTableSession(
    sessionId: string,
  ): Promise<ApiResult<ApiTableSession>> {
    return apiClient.post<ApiTableSession>(
      "/api/v1/table-sessions/close",
      { session_id: sessionId },
      { errorPrefix: "Failed to close table session" },
    );
  },

  /** Lists table service calls for a branch (UC-043). */
  async listServiceCalls(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiServiceCall[]>> {
    return apiClient.get<readonly ApiServiceCall[]>("/api/v1/service-calls", {
      params,
      errorPrefix: "Failed to list service calls",
    });
  },

  /** Creates a customer table service call (UC-043). */
  async createServiceCall(data: {
    readonly qr_token: string;
    readonly request_type: string;
  }): Promise<ApiResult<ApiServiceCall>> {
    return apiClient.post<ApiServiceCall>("/api/v1/service-calls", data, {
      errorPrefix: "Failed to create service call",
    });
  },

  /** Marks a service call resolved (UC-043). */
  async resolveServiceCall(callId: string): Promise<ApiResult<ApiServiceCall>> {
    return apiClient.patch<ApiServiceCall>(
      `/api/v1/service-calls/${callId}/resolve`,
      {},
      { errorPrefix: "Failed to resolve service call" },
    );
  },

  /**
   * Lists customer reviews for a branch (UC-041), unwrapping
   * ReviewSummaryResponse.
   */
  async listReviews(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiCustomerReview[]>> {
    const res = await apiClient.get<
      | readonly ApiCustomerReview[]
      | {
          readonly items?: readonly ApiCustomerReview[];
          readonly reviews?: readonly ApiCustomerReview[];
        }
    >("/api/v1/reviews", {
      params,
      errorPrefix: "Failed to list reviews",
    });
    if (!res.ok) {
      return res;
    }
    const payload = res.data;
    const reviews: readonly ApiCustomerReview[] = Array.isArray(payload)
      ? payload
      : "items" in payload && Array.isArray(payload.items)
        ? payload.items
        : "reviews" in payload && Array.isArray(payload.reviews)
          ? payload.reviews
          : [];
    return { ok: true, data: reviews };
  },

  /** Submits a customer dining review (UC-041). */
  async createReview(data: {
    readonly branch_id: string;
    readonly table_number?: string;
    readonly customer_name?: string;
    readonly customer_phone?: string;
    readonly rating: number;
    readonly topic?: string;
    readonly comment?: string;
  }): Promise<ApiResult<ApiCustomerReview>> {
    return apiClient.post<ApiCustomerReview>("/api/v1/reviews", data, {
      errorPrefix: "Failed to submit review",
    });
  },

  /** Loads saved customer home storefront config (null when never customized). */
  async getPortalConfig(): Promise<ApiResult<ApiPortalConfig | null>> {
    return apiClient.get<ApiPortalConfig | null>("/api/v1/portal-config", {
      errorPrefix: "Failed to load portal config",
    });
  },

  /** Saves customer home storefront config (MARKETING or IT_ADMIN). */
  async savePortalConfig(
    data: ApiPortalConfig,
  ): Promise<ApiResult<ApiPortalConfig>> {
    return apiClient.put<ApiPortalConfig>("/api/v1/portal-config", data, {
      errorPrefix: "Failed to save portal config",
    });
  },
};
