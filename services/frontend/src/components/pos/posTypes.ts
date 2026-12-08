import { type ConsolidatedBillItem } from "@/src/components/layout/LayoutPrimitives";

/** Target session and receipt identifier rendered in PaymentReceiptDialog. */
export interface ReceiptTarget {
  /** Consolidated receipt identifier e.g. RCP-1001. */
  readonly receiptId: string;
  /** Dining session identifier whose paid rounds are displayed. */
  readonly sessionId: string;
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
