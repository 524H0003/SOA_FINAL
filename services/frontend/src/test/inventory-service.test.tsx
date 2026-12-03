import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inventoryApi, inventoryOpsApi } from "@/src/services/api";
import { apiClient } from "@/src/services/api/client";
import { InventoryService } from "@/src/services/real-service/InventoryService";
import { convertApiIngredient } from "@/src/services/real-service/utils";

describe("InventoryService", () => {
  let inventoryService: InventoryService;

  beforeEach(() => {
    inventoryService = new InventoryService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a signed supplier via UC-042 inventoryOpsApi", async () => {
    vi.spyOn(inventoryOpsApi, "createSupplier").mockResolvedValue({
      ok: true,
      data: {
        id: "sup-1",
        name: "Supplier A",
        phone: "0123456789",
        category: "Thịt bò",
        contract_code: "HD-001",
        is_active: true,
      },
    });

    const result = await inventoryService.addSupplier({
      name: "Supplier A",
      phone: "0123456789",
      category: "Thịt bò",
      contractCode: "HD-001",
    });

    expect(result.ok).toBe(true);
    expect(result.data?.id).toBe("sup-1");
  });

  it("creates, receives, and cancels purchase orders (UC-042)", async () => {
    vi.spyOn(inventoryOpsApi, "createPurchaseOrder").mockResolvedValue({
      ok: true,
      data: {
        id: "po-1",
        branch_id: "br-1",
        supplier_id: "sup-1",
        status: "PENDING",
        expected_date: "2026-12-01",
        created_at: "2026-11-28T10:00:00Z",
      },
    });
    vi.spyOn(inventoryOpsApi, "receivePurchaseOrder").mockResolvedValue({
      ok: true,
      data: {
        id: "po-1",
        branch_id: "br-1",
        supplier_id: "sup-1",
        status: "RECEIVED",
        created_at: "2026-11-28T10:00:00Z",
      },
    });
    vi.spyOn(inventoryOpsApi, "cancelPurchaseOrder").mockResolvedValue({
      ok: true,
      data: {
        id: "po-1",
        branch_id: "br-1",
        supplier_id: "sup-1",
        status: "CANCELLED",
        created_at: "2026-11-28T10:00:00Z",
      },
    });

    const created = await inventoryService.createPurchaseOrder({
      branchId: "br-1",
      supplierId: "sup-1",
      orderDate: "2026-11-28",
      expectedDate: "2026-12-01",
      note: "Giao sáng",
      lines: [{ ingredientId: "ing-1", orderedQty: 10, unitCost: 150000 }],
    });
    expect(created.ok).toBe(true);

    const received = await inventoryService.receivePurchaseOrder(
      "po-1",
      new Map([["ing-1", 10]]),
      new Map([["ing-1", "2026-12-10"]]),
    );
    expect(received.ok).toBe(true);
    expect(received.data?.status).toBe("RECEIVED");

    const cancelled = await inventoryService.cancelPurchaseOrder("po-1");
    expect(cancelled.ok).toBe(true);
  });

  it("updates ingredient unit cost via UC-037 endpoint", async () => {
    vi.spyOn(inventoryApi, "updateIngredientPrice").mockResolvedValue({
      ok: true,
      data: {
        id: "ing-1",
        name: "Bò Mỹ",
        unit: "kg",
        unit_cost: 320000,
      },
    });

    const res = await inventoryService.updateIngredientPrice("ing-1", 320000);
    expect(res.ok).toBe(true);
    expect(res.data?.unitCost).toBe(320000);
  });

  it("unwraps StockQueryResponse envelope and maps physical/reserved stock fields", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      ok: true,
      data: {
        branch_id: "br-1",
        warehouse_id: "wh-1",
        total_items: 1,
        low_stock_count: 0,
        items: [
          {
            ingredient_id: "ing-1",
            warehouse_id: "wh-1",
            physical: "100.0000",
            reserved: "5.0000",
            available: "95.0000",
          },
        ],
      },
    });

    const stockRes = await inventoryApi.listStock({ branch_id: "br-1" });
    expect(stockRes.ok).toBe(true);
    if (!stockRes.ok) {
      return;
    }
    expect(stockRes.data).toHaveLength(1);
    const mapped = convertApiIngredient(
      { id: "ing-1", name: "Ba Chi Bo My", unit: "kg", unit_cost: 280000 },
      stockRes.data[0],
    );
    expect(mapped.warehouseId).toBe("wh-1");
    expect(mapped.physical).toBe(100);
    expect(mapped.hold).toBe(5);
  });
});
