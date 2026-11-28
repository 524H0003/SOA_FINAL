/**
 * Real Restaurant Service - Promotion & Voucher Management. Methods for
 * managing promotional vouchers.
 */

import { promotionApi } from "../api";
import type { OperationResult, Voucher } from "@/src/types/restaurant";
import type { CreateVoucherPayload } from "./types";
import { convertApiVoucherToFrontend } from "./utils";

/** Returns a visible failure for capabilities the backend does not expose. */
function unsupported(capability: string): OperationResult<never> {
  return {
    ok: false,
    message: `Chức năng ${capability} chưa được triển khai trên máy chủ.`,
  };
}

/** Provides PromotionService operations. */
export class PromotionService {
  /** Creates a new promotional voucher campaign. */
  public async createVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.upsertVoucher(payload);
  }

  /** Creates or updates a promotional voucher campaign. */
  public async upsertVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    try {
      const code = payload.code.trim().toUpperCase();
      const cleanMaxCap =
        payload.discountType === "PERCENT" &&
        payload.maxDiscountAmount !== undefined &&
        payload.maxDiscountAmount !== null &&
        payload.maxDiscountAmount > 0
          ? Math.round(payload.maxDiscountAmount)
          : undefined;

      let result: any;
      if (payload.originalCode) {
        const orig = payload.originalCode.trim().toUpperCase();
        result = await promotionApi.updateVoucher(orig, {
          code,
          discount_type:
            payload.discountType === "PERCENT" ? "percentage" : "fixed_amount",
          discount_value: payload.discountValue,
          max_discount_amount: cleanMaxCap,
          min_order_amount: Math.max(0, payload.minOrderAmount),
          usage_limit: Math.max(1, payload.usageLimit),
          start_date:
            payload.validFrom?.trim() || new Date().toISOString().slice(0, 10),
          end_date: payload.validUntil.trim() || "2026-12-31",
        });
      } else {
        result = await promotionApi.createVoucher({
          code,
          campaign_id: payload.campaignName.trim() || "Chiến dịch ưu đãi",
          discount_type:
            payload.discountType === "PERCENT" ? "percentage" : "fixed_amount",
          discount_value: payload.discountValue,
          max_discount_amount: cleanMaxCap,
          min_order_amount: Math.max(0, payload.minOrderAmount),
          usage_limit: Math.max(1, payload.usageLimit),
          start_date:
            payload.validFrom?.trim() || new Date().toISOString().slice(0, 10),
          end_date: payload.validUntil.trim() || "2026-12-31",
        });
      }
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to save voucher",
        };
      }
      const frontendVoucher = convertApiVoucherToFrontend(result.data);
      return {
        ok: true,
        message: payload.originalCode
          ? `Đã cập nhật chiến dịch ${code}.`
          : `Đã phát hành mã ưu đãi ${code}.`,
        data: frontendVoucher,
      };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi lưu voucher: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Deletes an unused voucher. */
  public async deleteVoucher(code: string): Promise<OperationResult<null>> {
    try {
      const result = await promotionApi.deleteVoucher(
        code.trim().toUpperCase(),
      );
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to delete voucher",
        };
      }
      return { ok: true, message: `Đã xóa mã ưu đãi ${code}.` };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi xóa voucher: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Toggles voucher activation switch. */
  public async toggleVoucher(code: string): Promise<void> {
    try {
      // First get the voucher to find its current state
      const result = await promotionApi.getVoucher(code.trim().toUpperCase());
      if (!result.ok) {
        console.error("Failed to get voucher:", result.error?.message);
        return;
      }
      const currentVoucher = result.data;
      // Toggle the is_active status
      const updateResult = await promotionApi.updateVoucher(
        code.trim().toUpperCase(),
        {
          is_active: !currentVoucher.is_active,
        },
      );
      if (!updateResult.ok) {
        console.error("Failed to toggle voucher:", updateResult.error?.message);
      }
    } catch (error) {
      console.error("Error toggling voucher:", error);
    }
  }

  /** Updates portal configuration (customer home banner/events/announcement). */
  public async updatePortalConfig(
    _config: {
      readonly slides: readonly any[];
      readonly events: readonly any[];
      readonly announcementActive: boolean;
      readonly announcementText: string;
    },
  ): Promise<OperationResult<null>> {
    return unsupported("cấu hình cổng khách hàng");
  }
}
