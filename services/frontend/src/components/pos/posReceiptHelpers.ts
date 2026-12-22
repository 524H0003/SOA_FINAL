import { useMemo } from "react";
import { formatVnd } from "@/src/utils/formatters";
import { buildConsolidatedItems, type ReceiptTarget } from "./posTypes";
import type { PosTableTab } from "@/src/components/layout/LayoutPrimitives";
import type { OrderRecord, Branch, MenuItem } from "@/src/types/restaurant";

/**
 * Computes receipt-related derived state from orders and branch info.
 *
 * @param receiptTarget - The target receipt to display.
 * @param state - The restaurant state containing orders and branches.
 * @returns Object with receipt orders, items, totals, and branch names.
 */
export function useReceiptDerivedState(
  receiptTarget: ReceiptTarget | null,
  state: {
    readonly orders: readonly OrderRecord[];
    readonly branches: readonly Branch[];
    readonly activeBranchId: string;
  },
) {
  const receiptOrders = useMemo(
    () =>
      receiptTarget
        ? state.orders.filter(
            (o) =>
              o.sessionId === receiptTarget.sessionId &&
              o.status !== "CANCELLED",
          )
        : [],
    [receiptTarget, state.orders],
  );

  const receiptItems = useMemo(
    () => buildConsolidatedItems(receiptOrders),
    [receiptOrders],
  );

  const receiptSubtotal = receiptOrders.reduce((s, o) => s + o.subtotal, 0);
  const receiptDiscount = receiptOrders.reduce(
    (s, o) => s + o.discountAmount,
    0,
  );
  const receiptFinalTotal = receiptOrders.reduce((s, o) => s + o.finalTotal, 0);
  const receiptVoucherCodes = Array.from(
    new Set(
      receiptOrders
        .map((o) => o.voucherCode)
        .filter((v): v is string => v !== null),
    ),
  );
  const latestPaidOrder = receiptOrders[receiptOrders.length - 1];
  const activeBranchName =
    state.branches.find((b) => b.id === state.activeBranchId)?.name ??
    "Lẩu À la carte — Quận 1";
  const receiptBranchName =
    state.branches.find((b) => b.id === latestPaidOrder?.branchId)?.name ??
    activeBranchName;

  return {
    receiptOrders,
    receiptItems,
    receiptSubtotal,
    receiptDiscount,
    receiptFinalTotal,
    receiptVoucherCodes,
    latestPaidOrder,
    activeBranchName,
    receiptBranchName,
  };
}

import type { DiningTable } from "@/src/types/restaurant";

/**
 * Computes table tabs for the POS table switcher.
 *
 * @param occupiedTables - The occupied tables.
 * @param state - The restaurant state containing orders.
 * @returns Array of table tab objects.
 */
export function useTableTabs(
  occupiedTables: readonly DiningTable[],
  state: { readonly orders: readonly OrderRecord[] },
): readonly PosTableTab[] {
  return useMemo(
    () =>
      occupiedTables.map((t): PosTableTab => {
        const tblOrders = t.activeSessionId
          ? state.orders.filter(
              (o) =>
                o.sessionId === t.activeSessionId && o.status !== "CANCELLED",
            )
          : [];
        const tblUnpaidTotal = tblOrders
          .filter((o) => o.paymentStatus === "UNPAID")
          .reduce((sum, o) => sum + o.finalTotal, 0);
        const tblPaidTotal = tblOrders
          .filter((o) => o.paymentStatus !== "UNPAID")
          .reduce((sum, o) => sum + o.finalTotal, 0);

        return {
          id: t.id,
          tableNumber: t.tableNumber,
          areaName: t.areaName,
          billState:
            tblUnpaidTotal > 0
              ? "UNPAID"
              : tblOrders.length > 0
                ? "PAID"
                : "EMPTY",
          billTotalText: formatVnd(
            tblUnpaidTotal > 0 ? tblUnpaidTotal : tblPaidTotal,
          ),
        };
      }),
    [occupiedTables, state.orders],
  );
}

/**
 * Computes filtered dishes for the POS menu.
 *
 * @param menuItems - All menu items.
 * @param activeCategory - Currently selected category.
 * @param dishQuery - Search query string.
 * @returns Filtered menu items.
 */
export function useFilteredDishes(
  menuItems: readonly MenuItem[],
  activeCategory: string,
  dishQuery: string,
) {
  return useMemo(() => {
    const clean = dishQuery.trim().toLowerCase();
    return menuItems.filter((m) => {
      const catMatch =
        activeCategory === "Tất cả" || m.category === activeCategory;
      if (!catMatch) {
        return false;
      }
      return clean.length === 0 || m.name.toLowerCase().includes(clean);
    });
  }, [menuItems, activeCategory, dishQuery]);
}

/**
 * Computes categories for the POS menu filter.
 *
 * @param menuItems - All menu items.
 * @returns Array of category strings including "Tất cả".
 */
export function useCategories(menuItems: readonly MenuItem[]) {
  return useMemo(() => {
    const unique = new Set<string>();
    for (const m of menuItems) {
      unique.add(m.category);
    }
    return ["Tất cả", ...Array.from(unique)];
  }, [menuItems]);
}

import type { Voucher } from "@/src/types/restaurant";

/**
 * Computes quick-pick vouchers for the POS voucher picker.
 *
 * @param vouchers - All vouchers.
 * @param activeBranchId - Current branch ID.
 * @returns Array of quick-pick voucher objects.
 */
export function useQuickPickVouchers(
  vouchers: readonly Voucher[],
  activeBranchId: string,
) {
  return useMemo(() => {
    const todayYmd = new Date().toISOString().slice(0, 10);
    return vouchers
      .filter(
        (v) =>
          v.isActive &&
          v.isPublic !== false &&
          (!v.validFrom || todayYmd >= v.validFrom) &&
          todayYmd <= v.validUntil &&
          (!v.branchId || v.branchId === activeBranchId) &&
          v.heldCount + v.consumedCount < v.usageLimit,
      )
      .map((v) => ({
        code: v.code,
        subtitle:
          v.discountType === "PERCENT"
            ? `Giảm ${v.discountValue}%`
            : `Giảm ${formatVnd(v.discountValue)}`,
      }));
  }, [vouchers, activeBranchId]);
}
