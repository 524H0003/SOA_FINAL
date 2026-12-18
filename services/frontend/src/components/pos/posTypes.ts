import { type ConsolidatedBillItem } from "@/src/components/layout/LayoutPrimitives";
import { type DailyStockAvailabilityRecord } from "@/src/types/restaurant";

/** Resolved ZONE-backed ordering status for a menu item. */
export interface DishZoneStatus {
  /** True when both catalog toggle and ZONE stock allow ordering. */
  readonly canOrder: boolean;
  /** Concise Vietnamese availability label. */
  readonly label: string;
  /** Highlight tone for badges and labels. */
  readonly tone: "ok" | "low" | "out";
}

/**
 * Computes ZONE-backed dish availability status from menu flag and shift
 * DailyStockAvailabilityRecord.
 */
export function resolveDishZoneStatus(
  dish: { readonly isAvailable: boolean },
  avail?: DailyStockAvailabilityRecord,
): DishZoneStatus {
  if (!dish.isAvailable) {
    return { canOrder: false, label: "Tạm ngưng phục vụ", tone: "out" };
  }
  if (!avail) {
    return { canOrder: true, label: "Đang bán", tone: "ok" };
  }
  if (!avail.isAvailable || avail.maxServings <= 0) {
    return {
      canOrder: false,
      label: "Hết tại Bếp/Bar — chờ tiếp kho",
      tone: "out",
    };
  }
  if (avail.isLowStock || avail.maxServings <= 5) {
    return {
      canOrder: true,
      label: `Sắp hết · Còn ${avail.maxServings} suất`,
      tone: "low",
    };
  }
  return {
    canOrder: true,
    label: `Còn ${avail.maxServings} suất`,
    tone: "ok",
  };
}

/** Target session and receipt identifier rendered in PaymentReceiptDialog. */
export interface ReceiptTarget {
  /** Consolidated receipt identifier e.g. RCP-1001. */
  readonly receiptId: string;
  /** Dining session identifier whose paid rounds are displayed. */
  readonly sessionId: string;
  /** Settled payment status captured immediately on checkout. */
  readonly paymentStatus?: "PAID_CASH" | "PAID_ONLINE";
}

/**
 * Aggregates order lines into consolidated bill items by dish, modifier, and
 * unit price.
 */
export function buildConsolidatedItems(
  orders: readonly {
    readonly lines: readonly {
      readonly name: string;
      readonly modifierName: string;
      readonly unitPrice: number;
      readonly quantity: number;
    }[];
  }[],
): readonly ConsolidatedBillItem[] {
  const map = new Map<string, ConsolidatedBillItem>();
  for (const ord of orders) {
    for (const line of ord.lines) {
      const key = `${line.name}::${line.modifierName}::${line.unitPrice}`;
      const prev = map.get(key);
      if (prev) {
        map.set(key, {
          ...prev,
          quantity: prev.quantity + line.quantity,
          lineTotal: prev.lineTotal + line.unitPrice * line.quantity,
        });
      } else {
        map.set(key, {
          name: line.name,
          modifierName: line.modifierName,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.unitPrice * line.quantity,
        });
      }
    }
  }
  return Array.from(map.values());
}
