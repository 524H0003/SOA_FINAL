import { describe, expect, it } from "vitest";

import {
  buildShiftPrepDrafts,
  computeKdsTempMemoryStatus,
} from "@/src/components/kitchen/useKdsShiftPrep";
import {
  convertApiShelfLifeLabel,
  convertApiWasteDisposal,
} from "@/src/services/real-service/utils";
import type { MenuItem, OrderRecord } from "@/src/types/restaurant";

describe("KDS temp memory, waste VND, and shelf-life updatedAt", () => {
  it("maps waste disposal VND loss and shelf-life label updatedAt", () => {
    const waste = convertApiWasteDisposal({
      id: "wd-1",
      branch_id: "br-1",
      ingredient_id: "ing-1",
      quantity: "2",
      unit_cost: "150000",
      loss_value: "300000.00",
      reason_category: "SPOILED",
      created_at: "2026-12-18T08:00:00Z",
    });
    expect(waste.unitCost).toBe(150000);
    expect(waste.lossValue).toBe(300000);

    const lbl = convertApiShelfLifeLabel({
      id: "lbl-1",
      branch_id: "br-1",
      label_type: "RAW_OPENED",
      ingredient_id: "ing-1",
      batch_qty_label: "1 khay",
      deduct_stock_qty: 1,
      effective_expiry_at: "2026-12-19T08:00:00Z",
      status: "ACTIVE",
      updated_at: "2026-12-18T09:15:00Z",
    });
    expect(lbl.updatedAt).toBe("2026-12-18T09:15:00Z");
  });

  it("deducts BOM in KDS temp memory on new orders and alerts immediately", () => {
    const menuItems: readonly MenuItem[] = [
      {
        id: "dish-1",
        category: "Thit",
        station: "HOT_POT",
        name: "Bo My",
        description: "",
        price: 150000,
        isAvailable: true,
        modifiers: [],
        bom: [
          {
            ingredientId: "ing-1",
            ingredientName: "Ba chi bo",
            baseQuantity: 0.5,
            unit: "kg",
          },
        ],
      },
    ];
    const drafts = buildShiftPrepDrafts(
      menuItems,
      [
        {
          id: "ing-1",
          sku: "NVL-BO-01",
          warehouseId: "wh-1",
          name: "Ba chi bo",
          unit: "kg",
          physical: 1,
          hold: 0,
          consumedToday: 0,
          minThreshold: 0.5,
        },
      ],
      [],
      [],
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.preparedQty).toBe(1);

    const makeOrder = (
      id: string,
      status: OrderRecord["status"],
      qty: number,
      createdAt: string,
    ): OrderRecord => ({
      id,
      branchId: "br-1",
      tableId: "t-1",
      tableNumber: "B1",
      sessionId: "s-1",
      roundNumber: 1,
      lines: [
        {
          menuItemId: "dish-1",
          name: "Bo My",
          station: "HOT_POT",
          modifierName: "Tieu chuan",
          quantityFactor: 1,
          unitPrice: 150000,
          quantity: qty,
          note: "",
        },
      ],
      subtotal: 150000 * qty,
      voucherCode: null,
      discountAmount: 0,
      finalTotal: 150000 * qty,
      status,
      paymentStatus: "UNPAID",
      ingredientsPicked: false,
      receiptId: null,
      createdAt,
    });

    const status = computeKdsTempMemoryStatus(
      {
        branchId: "br-1",
        shiftDate: "2026-12-18",
        preparedAt: "2026-12-18T09:00:00Z",
        baselineOrderIds: ["ord-old"],
        items: drafts,
      },
      menuItems,
      [
        makeOrder("ord-old", "PENDING_KITCHEN", 2, "2026-12-18T08:50:00Z"),
        makeOrder("ord-cancelled", "CANCELLED", 5, "2026-12-18T09:05:00Z"),
        makeOrder("ord-new", "PENDING_KITCHEN", 2, "2026-12-18T09:10:00Z"),
      ],
    );
    expect(status.deductedOrderCount).toBe(1);
    expect(status.outOfStockIngredients).toHaveLength(1);
    expect(status.outOfStockDishes).toHaveLength(1);
    expect(status.outOfStockDishes[0]?.dishName).toBe("Bo My");
  });
});
