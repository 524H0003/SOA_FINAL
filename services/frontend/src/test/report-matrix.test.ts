import { describe, expect, it } from "vitest";

import type { MenuItem, OrderRecord } from "@/src/types/restaurant";
import { buildMonthlyCogsMatrix } from "@/src/components/reports/reportMatrixHelpers";

const menuItem = {
  id: "dish-1",
  category: "Hotpot",
  station: "HOT_POT",
  name: "Broth",
  description: "",
  price: 100_000,
  isAvailable: true,
  modifiers: [],
  bom: [
    {
      ingredientId: "ingredient-1",
      ingredientName: "Beef",
      baseQuantity: 1,
      unit: "KG",
    },
  ],
} satisfies MenuItem;

const paidOrder = {
  id: "order-1",
  branchId: "branch-1",
  createdAt: "2026-01-15T12:00:00Z",
  tableId: "table-1",
  tableNumber: "T01",
  sessionId: "session-1",
  roundNumber: 1,
  lines: [
    {
      menuItemId: "dish-1",
      name: "Broth",
      station: "HOT_POT",
      modifierName: "",
      quantityFactor: 1,
      unitPrice: 100_000,
      quantity: 2,
      note: "",
    },
  ],
  subtotal: 200_000,
  voucherCode: null,
  discountAmount: 0,
  finalTotal: 200_000,
  status: "COMPLETED",
  paymentStatus: "PAID_CASH",
  ingredientsPicked: true,
  receiptId: "receipt-1",
} satisfies OrderRecord;

function buildMatrix(orders: readonly OrderRecord[]) {
  return buildMonthlyCogsMatrix({
    fromDate: "2026-01-15",
    toDate: "2026-01-15",
    activeBranchId: "branch-1",
    menuItems: [menuItem],
    ingredients: [],
    purchaseOrders: [],
    orders,
  });
}

describe("buildMonthlyCogsMatrix", () => {
  it("uses only recorded sales and reports missing costs as unavailable", () => {
    const empty = buildMatrix([]);
    expect(empty.grandQty).toBe(0);
    expect(empty.grandRevenue).toBe(0);

    const actual = buildMatrix([paidOrder]);
    expect(actual.grandQty).toBe(2);
    expect(actual.grandRevenue).toBe(200_000);
    expect(actual.grandCost).toBeNull();
    expect(actual.grandCostPct).toBeNull();
  });
});
