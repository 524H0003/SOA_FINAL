/**
 * Promotion API module. Provides typed methods for promotion, campaign,
 * voucher, and voucher hold operations.
 */

import { apiClient, type ApiResult } from "./client";

/** Promotion types */
export interface Promotion {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly discount_type: "percentage" | "fixed_amount";
  readonly discount_value: number;
  readonly min_order_amount: number;
  readonly max_discount_amount: number | null;
  readonly start_date: string;
  readonly end_date: string;
  readonly is_active: boolean;
  readonly usage_limit: number;
  readonly used_count: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreatePromotionRequest {
  readonly name: string;
  readonly description: string;
  readonly discount_type: "percentage" | "fixed_amount";
  readonly discount_value: number;
  readonly min_order_amount: number;
  readonly max_discount_amount?: number;
  readonly start_date: string;
  readonly end_date: string;
  readonly usage_limit: number;
}

export interface UpdatePromotionRequest {
  readonly name?: string;
  readonly description?: string;
  readonly discount_type?: "percentage" | "fixed_amount";
  readonly discount_value?: number;
  readonly min_order_amount?: number;
  readonly max_discount_amount?: number | null;
  readonly start_date?: string;
  readonly end_date?: string;
  readonly is_active?: boolean;
  readonly usage_limit?: number;
}

export interface ApplyPromotionRequest {
  readonly order_id: string;
  readonly promotion_code: string;
}

export interface ConfirmVoucherHoldRequest {
  readonly hold_id: string;
}

export interface ConsumeVoucherHoldRequest {
  readonly order_id: string;
  readonly voucher_code: string;
}

export interface ReleaseVoucherHoldRequest {
  readonly hold_id: string;
}

export interface PromotionReportRequest {
  readonly start_date: string;
  readonly end_date: string;
  readonly promotion_id?: string;
}

/** Campaign types */
export interface Campaign {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly start_date: string;
  readonly end_date: string;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreateCampaignRequest {
  readonly name: string;
  readonly description: string;
  readonly start_date: string;
  readonly end_date: string;
}

export interface UpdateCampaignRequest {
  readonly name?: string;
  readonly description?: string;
  readonly start_date?: string;
  readonly end_date?: string;
  readonly is_active?: boolean;
}

/** Voucher types */
export interface Voucher {
  readonly id: string;
  readonly campaign_id: string;
  readonly code: string;
  readonly discount_type: "percentage" | "fixed_amount";
  readonly discount_value: number;
  readonly min_order_amount: number;
  readonly max_discount_amount: number | null;
  readonly usage_limit: number;
  readonly used_count: number;
  readonly start_date: string;
  readonly end_date: string;
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreateVoucherRequest {
  readonly campaign_id: string;
  readonly code: string;
  readonly discount_type: "percentage" | "fixed_amount";
  readonly discount_value: number;
  readonly min_order_amount: number;
  readonly max_discount_amount?: number;
  readonly usage_limit: number;
  readonly start_date: string;
  readonly end_date: string;
}

export interface UpdateVoucherRequest {
  readonly code?: string;
  readonly discount_type?: "percentage" | "fixed_amount";
  readonly discount_value?: number;
  readonly min_order_amount?: number;
  readonly max_discount_amount?: number | null;
  readonly usage_limit?: number;
  readonly start_date?: string;
  readonly end_date?: string;
  readonly is_active?: boolean;
}

/** Voucher Hold types */
export interface VoucherHold {
  readonly id: string;
  readonly voucher_id: string;
  readonly order_id: string | null;
  readonly status:
    "pending" | "confirmed" | "consumed" | "released" | "expired";
  readonly expires_at: string;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreateVoucherHoldRequest {
  readonly voucher_id: string;
  readonly order_id?: string;
  readonly expires_at: string;
}

export interface UpdateVoucherHoldRequest {
  readonly status?:
    "pending" | "confirmed" | "consumed" | "released" | "expired";
  readonly order_id?: string;
  readonly expires_at?: string;
}

/** Promotion API */
export const promotionApi = {
  // Promotions
  async applyPromotion(
    data: ApplyPromotionRequest,
  ): Promise<ApiResult<{ discount_amount: number; promotion: Promotion }>> {
    return apiClient.post<{ discount_amount: number; promotion: Promotion }>(
      "/api/v1/promotions/apply",
      data,
      {
        errorPrefix: "Failed to apply promotion",
      },
    );
  },

  async confirmVoucherHold(
    data: ConfirmVoucherHoldRequest,
  ): Promise<ApiResult<VoucherHold>> {
    return apiClient.post<VoucherHold>(
      "/api/v1/promotions/holds/confirm",
      data,
      {
        errorPrefix: "Failed to confirm voucher hold",
      },
    );
  },

  async consumeVoucherHold(
    data: ConsumeVoucherHoldRequest,
  ): Promise<ApiResult<VoucherHold>> {
    return apiClient.post<VoucherHold>(
      "/api/v1/promotions/holds/consume",
      data,
      {
        errorPrefix: "Failed to consume voucher hold",
      },
    );
  },

  async releaseVoucherHold(
    data: ReleaseVoucherHoldRequest,
  ): Promise<ApiResult<void>> {
    return apiClient.post<void>("/api/v1/promotions/holds/release", data, {
      errorPrefix: "Failed to release voucher hold",
    });
  },

  async getPromotionReport(data: PromotionReportRequest): Promise<
    ApiResult<{
      total_discount: number;
      total_orders: number;
      promotions: Array<{
        promotion_id: string;
        name: string;
        discount_amount: number;
        order_count: number;
      }>;
    }>
  > {
    return apiClient.post<{
      total_discount: number;
      total_orders: number;
      promotions: Array<{
        promotion_id: string;
        name: string;
        discount_amount: number;
        order_count: number;
      }>;
    }>("/api/v1/promotions/report", data, {
      errorPrefix: "Failed to get promotion report",
    });
  },

  async expireHolds(): Promise<ApiResult<{ expired_count: number }>> {
    return apiClient.post<{ expired_count: number }>(
      "/api/v1/promotions/expire-holds",
      undefined,
      {
        errorPrefix: "Failed to expire holds",
      },
    );
  },

  // Campaigns
  async listCampaigns(params?: {
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Campaign[]; total: number }>> {
    return apiClient.get<{ items: Campaign[]; total: number }>(
      "/api/v1/campaigns",
      {
        params,
        errorPrefix: "Failed to list campaigns",
      },
    );
  },

  async getCampaign(id: string): Promise<ApiResult<Campaign>> {
    return apiClient.get<Campaign>(`/api/v1/campaigns/${id}`, {
      errorPrefix: "Failed to get campaign",
    });
  },

  async createCampaign(
    data: CreateCampaignRequest,
  ): Promise<ApiResult<Campaign>> {
    return apiClient.post<Campaign>("/api/v1/campaigns", data, {
      errorPrefix: "Failed to create campaign",
    });
  },

  async updateCampaign(
    id: string,
    data: UpdateCampaignRequest,
  ): Promise<ApiResult<Campaign>> {
    return apiClient.put<Campaign>(`/api/v1/campaigns/${id}`, data, {
      errorPrefix: "Failed to update campaign",
    });
  },

  async deleteCampaign(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/campaigns/${id}`, {
      errorPrefix: "Failed to delete campaign",
    });
  },

  // Vouchers
  async listVouchers(params?: {
    campaign_id?: string;
    is_active?: boolean;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Voucher[]; total: number }>> {
    return apiClient.get<{ items: Voucher[]; total: number }>(
      "/api/v1/vouchers",
      {
        params,
        errorPrefix: "Failed to list vouchers",
      },
    );
  },

  async getVoucher(id: string): Promise<ApiResult<Voucher>> {
    return apiClient.get<Voucher>(`/api/v1/vouchers/${id}`, {
      errorPrefix: "Failed to get voucher",
    });
  },

  async createVoucher(data: CreateVoucherRequest): Promise<ApiResult<Voucher>> {
    return apiClient.post<Voucher>("/api/v1/vouchers", data, {
      errorPrefix: "Failed to create voucher",
    });
  },

  async updateVoucher(
    id: string,
    data: UpdateVoucherRequest,
  ): Promise<ApiResult<Voucher>> {
    return apiClient.put<Voucher>(`/api/v1/vouchers/${id}`, data, {
      errorPrefix: "Failed to update voucher",
    });
  },

  async deleteVoucher(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/vouchers/${id}`, {
      errorPrefix: "Failed to delete voucher",
    });
  },

  // Voucher Holds
  async listVoucherHolds(params?: {
    voucher_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: VoucherHold[]; total: number }>> {
    return apiClient.get<{ items: VoucherHold[]; total: number }>(
      "/api/v1/voucher-holds",
      {
        params,
        errorPrefix: "Failed to list voucher holds",
      },
    );
  },

  async getVoucherHold(id: string): Promise<ApiResult<VoucherHold>> {
    return apiClient.get<VoucherHold>(`/api/v1/voucher-holds/${id}`, {
      errorPrefix: "Failed to get voucher hold",
    });
  },

  async createVoucherHold(
    data: CreateVoucherHoldRequest,
  ): Promise<ApiResult<VoucherHold>> {
    return apiClient.post<VoucherHold>("/api/v1/voucher-holds", data, {
      errorPrefix: "Failed to create voucher hold",
    });
  },

  async updateVoucherHold(
    id: string,
    data: UpdateVoucherHoldRequest,
  ): Promise<ApiResult<VoucherHold>> {
    return apiClient.put<VoucherHold>(`/api/v1/voucher-holds/${id}`, data, {
      errorPrefix: "Failed to update voucher hold",
    });
  },

  async deleteVoucherHold(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/voucher-holds/${id}`, {
      errorPrefix: "Failed to delete voucher hold",
    });
  },
};
