/**
 * Real Restaurant Service - Calculation Utilities. Pure calculation methods for
 * BOM, voucher evaluation, and stock computation.
 */

import type {
  Ingredient,
  MenuItem,
  OrderLine,
  Voucher,
  Warehouse,
} from "@/src/types/restaurant";
import type { VoucherEvalResult } from "./types";
import { formatVnd } from "@/src/utils/formatters";

/** Pure calculation helper for vouchers, BOM mapping, and expiry bounds. */
export class CalculationService {
  /** Evaluates voucher eligibility. */
  public evaluateVoucher(
    vouchers: readonly Voucher[],
    code: string | null,
    subtotal: number,
    branchId?: string,
  ): VoucherEvalResult {
    if (code === null || code.trim().length === 0) {
      return { ok: true, message: "", appliedCode: null, discountAmount: 0 };
    }
    const clean = code.trim().toUpperCase();
    const voucher = vouchers.find((v) => v.code === clean);
    if (!voucher || !voucher.isActive) {
      return {
        ok: false,
        message: "Mã khuyến mãi không tồn tại hoặc đã ngừng áp dụng.",
        appliedCode: null,
        discountAmount: 0,
      };
    }
    const todayYmd = new Date().toISOString().slice(0, 10);
    if (voucher.validFrom && todayYmd < voucher.validFrom) {
      return {
        ok: false,
        message: `Mã ${clean} chưa tới thời gian áp dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (todayYmd > voucher.validUntil) {
      return {
        ok: false,
        message: `Mã ${clean} đã hết hạn sử dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (voucher.branchId && branchId && voucher.branchId !== branchId) {
      return {
        ok: false,
        message: `Mã ${clean} không áp dụng tại chi nhánh hiện tại.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (voucher.heldCount + voucher.consumedCount >= voucher.usageLimit) {
      return {
        ok: false,
        message: `Mã ${clean} đã hết lượt sử dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (subtotal < voucher.minOrderAmount) {
      return {
        ok: false,
        message: `Mã ${clean} áp dụng cho đơn từ ${formatVnd(voucher.minOrderAmount)}.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    const uncappedDiscount =
      voucher.discountType === "PERCENT"
        ? (subtotal * voucher.discountValue) / 100
        : voucher.discountValue;
    const cappedByVoucher =
      voucher.discountType === "PERCENT" &&
      voucher.maxDiscountAmount !== undefined &&
      voucher.maxDiscountAmount !== null &&
      voucher.maxDiscountAmount > 0
        ? Math.min(uncappedDiscount, voucher.maxDiscountAmount)
        : uncappedDiscount;
    return {
      ok: true,
      message: `Đã áp dụng mã ${clean}.`,
      appliedCode: clean,
      discountAmount: Math.min(subtotal, Math.round(cappedByVoucher)),
    };
  }

  /** Aggregates BOM quantities required across order lines. */
  public computeBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
  ): Map<string, number> {
    const totals = new Map<string, number>();
    for (const line of lines) {
      const dish = menuItems.find((m) => m.id === line.menuItemId);
      if (!dish) {
        continue;
      }
      for (const bom of dish.bom) {
        const needed = bom.baseQuantity * line.quantityFactor * line.quantity;
        const prev = totals.get(bom.ingredientId) ?? 0;
        totals.set(bom.ingredientId, Number((prev + needed).toFixed(3)));
      }
    }
    return totals;
  }

  /** Remaps global BOM ingredient IDs to the target branch's local warehouses. */
  public resolveBranchBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
    branchId: string,
    ingredients: readonly Ingredient[],
    warehouses: readonly Warehouse[],
  ): Map<string, number> {
    const baseMap = this.computeBomMap(lines, menuItems);
    const branchWhIds = new Set(
      warehouses.filter((w) => w.branchId === branchId).map((w) => w.id),
    );
    const resolved = new Map<string, number>();

    for (const [baseId, qty] of baseMap.entries()) {
      const baseIng = ingredients.find((i) => i.id === baseId);
      let targetId = baseId;
      if (baseIng && !branchWhIds.has(baseIng.warehouseId)) {
        const localIng = ingredients.find(
          (i) => branchWhIds.has(i.warehouseId) && i.name === baseIng.name,
        );
        if (localIng) {
          targetId = localIng.id;
        }
      }
      const prev = resolved.get(targetId) ?? 0;
      resolved.set(targetId, Number((prev + qty).toFixed(3)));
    }
    return resolved;
  }

  /** Computes effective expiry ISO timestamp bounded by supplier primary expiry. */
  public resolveBoundedExpiryIso(
    targetMs: number,
    primaryExpiryDate?: string,
  ): string {
    if (!primaryExpiryDate) {
      return new Date(targetMs).toISOString();
    }
    const primaryEndMs = new Date(`${primaryExpiryDate}T23:59:59`).getTime();
    if (Number.isNaN(primaryEndMs)) {
      return new Date(targetMs).toISOString();
    }
    return new Date(Math.min(targetMs, primaryEndMs)).toISOString();
  }
}
