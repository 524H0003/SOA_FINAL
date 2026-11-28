/**
 * Real Restaurant Service - Promotion, Voucher & Revenue-Cost Matrix Reporting
 * Operations backed by Phase 5 `promotion-service` (`UC-034`..`UC-041`).
 */

import { paymentApi } from "../api/payment";
import { promotionApi } from "../api/promotion";
import type {
  ApiRevenueCostMatrix,
  ApiTipPool,
  CreateVoucherPayload,
  OperationResult,
  Voucher,
} from "./types";
import { convertApiCampaignToVoucher } from "./utils";

/** Converts a YYYY-MM-DD date string to an ISO UTC timestamp. */
function toIsoDate(ymd: string | undefined, endOfDay: boolean): string {
  const clean = ymd?.trim() || new Date().toISOString().slice(0, 10);
  if (clean.includes("T")) {
    return clean;
  }
  return endOfDay ? `${clean}T23:59:59Z` : `${clean}T00:00:00Z`;
}

/** Promotion campaign management and UC-041 Revenue/BOM Cost Matrix service. */
export class PromotionService {
  /** Creates a new marketing campaign / voucher rule (UC-034). */
  public async createVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    const res = await promotionApi.createCampaign({
      code: payload.code.trim().toUpperCase(),
      name: payload.campaignName.trim(),
      branch_id: payload.branchId ?? null,
      discount_type:
        payload.discountType === "PERCENT" ? "PERCENT" : "FIXED_AMOUNT",
      discount_value: payload.discountValue,
      max_discount: payload.maxDiscountAmount ?? null,
      min_order_amount: payload.minOrderAmount,
      starts_at: toIsoDate(payload.validFrom, false),
      ends_at: toIsoDate(payload.validUntil, true),
      usage_limit: payload.usageLimit,
      is_public: payload.isPublic ?? true,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo mã khuyến mãi ${res.data.code}.`,
      data: convertApiCampaignToVoucher(res.data),
    };
  }

  /** Creates or updates a marketing voucher by originalCode or code (UC-034). */
  public async upsertVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    if (!payload.originalCode) {
      return this.createVoucher(payload);
    }
    const listRes = await promotionApi.listCampaigns();
    const existing = listRes.ok
      ? listRes.data.find(
          (c) =>
            c.code === payload.originalCode?.toUpperCase() ||
            c.id === payload.originalCode,
        )
      : undefined;
    if (!existing) {
      return this.createVoucher(payload);
    }
    const res = await promotionApi.updateCampaign(existing.id, {
      name: payload.campaignName.trim(),
      discount_type:
        payload.discountType === "PERCENT" ? "PERCENT" : "FIXED_AMOUNT",
      discount_value: payload.discountValue,
      max_discount: payload.maxDiscountAmount ?? null,
      min_order_amount: payload.minOrderAmount,
      starts_at: toIsoDate(payload.validFrom, false),
      ends_at: toIsoDate(payload.validUntil, true),
      usage_limit: payload.usageLimit,
      is_public: payload.isPublic ?? true,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã cập nhật mã khuyến mãi ${res.data.code}.`,
      data: convertApiCampaignToVoucher(res.data),
    };
  }

  /** Soft-deletes a campaign / voucher by code or id (UC-034). */
  public async deleteVoucher(code: string): Promise<OperationResult<null>> {
    const listRes = await promotionApi.listCampaigns();
    const match = listRes.ok
      ? listRes.data.find(
          (c) => c.code === code.toUpperCase() || c.id === code,
        )
      : undefined;
    if (!match) {
      return { ok: false, message: `Không tìm thấy mã khuyến mãi ${code}.` };
    }
    const res = await promotionApi.deleteCampaign(match.id);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã xóa mã khuyến mãi ${match.code}.`,
      data: null,
    };
  }

  /** Toggles a campaign active state (ends immediately when active). */
  public async toggleVoucher(code: string): Promise<void> {
    const listRes = await promotionApi.listCampaigns();
    const match = listRes.ok
      ? listRes.data.find(
          (c) => c.code === code.toUpperCase() || c.id === code,
        )
      : undefined;
    if (!match) {
      return;
    }
    if (match.is_active) {
      await promotionApi.endCampaign(match.id);
    } else {
      await promotionApi.updateCampaign(match.id, { is_active: true });
    }
  }

  /** Fetches the live UC-041 Revenue, BOM Cost Matrix, and Tip Pool report. */
  public async getRevenueCostMatrix(
    branchId: string,
    from: string,
    to: string,
  ): Promise<OperationResult<ApiRevenueCostMatrix>> {
    const res = await promotionApi.getRevenueCostMatrix({
      branch_id: branchId,
      from,
      to,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã tải báo cáo tài chính.", data: res.data };
  }

  /** Fetches the separated Tip Pool ledger from payment-service (BR-023). */
  public async getTipPool(
    branchId?: string,
    from?: string,
    to?: string,
  ): Promise<OperationResult<ApiTipPool>> {
    const res = await paymentApi.listTips({
      branch_id: branchId,
      from,
      to,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã tải sổ quỹ tiền Tip.", data: res.data };
  }
}
