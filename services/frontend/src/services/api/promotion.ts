/**
 * Promotion & Reporting Facade API module aligned with Phase 5
 * `promotion-service` (`UC-033`..`UC-036`, `UC-040`).
 */

import { apiClient, type ApiResult } from "./client";

/** Campaign / voucher configuration returned by /api/v1/campaigns & /vouchers. */
export interface ApiCampaign {
  /** Campaign UUID. */
  readonly id: string;
  /** Uppercase voucher code. */
  readonly code: string;
  /** Campaign display name. */
  readonly name: string;
  /** Optional branch UUID scope. */
  readonly branch_id?: string | null;
  /** Discount mode PERCENT | FIXED_AMOUNT. */
  readonly discount_type: string;
  /** Numeric discount value. */
  readonly discount_value: number | string;
  /** Optional VND discount cap. */
  readonly max_discount?: number | string | null;
  /** Minimum order amount. */
  readonly min_order_amount: number | string;
  /** Validity start ISO timestamp. */
  readonly starts_at: string;
  /** Validity end ISO timestamp. */
  readonly ends_at: string;
  /** Optional usage cap. */
  readonly usage_limit?: number | null;
  /** Currently held active voucher reservations. */
  readonly held_count?: number;
  /** Total consumed voucher usages. */
  readonly consumed_count?: number;
  /** Total released/expired holds. */
  readonly released_count?: number;
  /** Total VND discount applied across consumed usages. */
  readonly total_discount_applied?: number | string;
  /** Public quick-pick visibility flag. */
  readonly is_public: boolean;
  /** Active flag. */
  readonly is_active: boolean;
}

/** Daily row returned by UC-040 GET /api/v1/reports/revenue-cost-matrix. */
export interface ApiDailyMatrixRow {
  /** Calendar date YYYY-MM-DD in Asia/Ho_Chi_Minh. */
  readonly report_date: string;
  /** Completed paid order count. */
  readonly order_count: number;
  /** Gross food revenue before voucher discount. */
  readonly food_revenue: number | string;
  /** Voucher discount cost. */
  readonly voucher_discount_cost: number | string;
  /** Net revenue excluding tips. */
  readonly net_revenue: number | string;
  /** Total BOM ingredient cost. */
  readonly bom_ingredient_cost: number | string;
  /** BOM cost percentage over net revenue. */
  readonly cost_ratio_pct: number | string;
  /** Gross profit (net_revenue - bom_ingredient_cost). */
  readonly gross_profit: number | string;
  /** Separated Tip Pool sum (BR-023). */
  readonly tip_pool_total: number | string;
}

/** Full UC-040 Revenue, BOM Cost Matrix, and separated Tip Pool payload. */
export interface ApiRevenueCostMatrix {
  /** Branch UUID. */
  readonly branch_id: string;
  /** Start date YYYY-MM-DD. */
  readonly from_date: string;
  /** End date YYYY-MM-DD. */
  readonly to_date: string;
  /** Total completed orders in period. */
  readonly total_orders: number;
  /** Total food revenue. */
  readonly total_food_revenue: number | string;
  /** Total voucher discount cost. */
  readonly total_voucher_discount_cost: number | string;
  /** Total net revenue. */
  readonly total_net_revenue: number | string;
  /** Total BOM ingredient cost. */
  readonly total_bom_ingredient_cost: number | string;
  /** Average BOM cost percentage. */
  readonly average_cost_ratio_pct: number | string;
  /** Total gross profit. */
  readonly total_gross_profit: number | string;
  /** Total separated Tip Pool (BR-023). */
  readonly total_tip_pool: number | string;
  /** Per-day breakdown rows. */
  readonly daily_rows: readonly ApiDailyMatrixRow[];
}

/** Promotion & Reporting Facade HTTP API adapter. */
export const promotionApi = {
  /** Lists campaigns or public vouchers (UC-033). */
  async listCampaigns(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiCampaign[]>> {
    return apiClient.get<readonly ApiCampaign[]>("/api/v1/campaigns", {
      params,
      errorPrefix: "Failed to list campaigns",
    });
  },

  /** Creates a campaign / voucher rule (UC-033). */
  async createCampaign(data: {
    readonly code: string;
    readonly name: string;
    readonly branch_id?: string | null;
    readonly discount_type: "PERCENT" | "FIXED_AMOUNT";
    readonly discount_value: number;
    readonly max_discount?: number | null;
    readonly min_order_amount: number;
    readonly starts_at: string;
    readonly ends_at: string;
    readonly usage_limit?: number | null;
    readonly is_public?: boolean;
  }): Promise<ApiResult<ApiCampaign>> {
    return apiClient.post<ApiCampaign>("/api/v1/campaigns", data, {
      errorPrefix: "Failed to create campaign",
    });
  },

  /** Updates a campaign / voucher rule (UC-033). */
  async updateCampaign(
    id: string,
    data: {
      readonly name?: string;
      readonly discount_type?: "PERCENT" | "FIXED_AMOUNT";
      readonly discount_value?: number;
      readonly max_discount?: number | null;
      readonly min_order_amount?: number;
      readonly starts_at?: string;
      readonly ends_at?: string;
      readonly usage_limit?: number | null;
      readonly is_public?: boolean;
      readonly is_active?: boolean;
    },
  ): Promise<ApiResult<ApiCampaign>> {
    return apiClient.patch<ApiCampaign>(`/api/v1/campaigns/${id}`, data, {
      errorPrefix: "Failed to update campaign",
    });
  },

  /** Ends a campaign immediately while preserving hold/usage history (UC-033). */
  async endCampaign(id: string): Promise<ApiResult<ApiCampaign>> {
    return apiClient.post<ApiCampaign>(
      `/api/v1/campaigns/${id}/end`,
      {},
      { errorPrefix: "Failed to end campaign" },
    );
  },

  /** Soft-deletes a campaign (UC-033). */
  async deleteCampaign(id: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/campaigns/${id}`, {
      errorPrefix: "Failed to delete campaign",
    });
  },

  /** Evaluates a voucher code against an order subtotal (UC-034). */
  async applyPromotion(data: {
    readonly voucher_code: string;
    readonly order_subtotal: number;
    readonly branch_id?: string;
    readonly order_id?: string;
    readonly reserve?: boolean;
  }): Promise<
    ApiResult<{
      readonly eligible: boolean;
      readonly voucher_code: string;
      readonly discount_amount: number | string;
      readonly final_amount: number | string;
      readonly hold_id?: string | null;
      readonly reason?: string | null;
    }>
  > {
    return apiClient.post("/api/v1/promotions/apply", data, {
      errorPrefix: "Failed to evaluate voucher",
    });
  },

  /** Fetches the UC-040 daily Revenue, BOM Cost Matrix, and Tip Pool report. */
  async getRevenueCostMatrix(params: {
    readonly branch_id: string;
    readonly from: string;
    readonly to: string;
  }): Promise<ApiResult<ApiRevenueCostMatrix>> {
    return apiClient.get<ApiRevenueCostMatrix>(
      "/api/v1/reports/revenue-cost-matrix",
      { params, errorPrefix: "Failed to load revenue-cost matrix" },
    );
  },
};
