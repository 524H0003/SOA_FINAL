import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inventoryApi, inventoryOpsApi } from "@/src/services/api";
import { apiClient } from "@/src/services/api/client";
import { resolveDishZoneStatus } from "@/src/components/pos/posTypes";
import { InventoryExtendedService } from "@/src/services/real-service/InventoryExtendedService";
import { InventoryService } from "@/src/services/real-service/InventoryService";
import {
  convertApiIngredient,
  convertApiPurchaseOrder,
  convertApiStocktake,
  convertApiSupplierSku,
} from "@/src/services/real-service/utils";
import {
  findSavedSupplierSku,
  groupSupplierSkusByIngredient,
} from "@/src/components/inventory/inventoryHelpers";
import { loadWarehouseStocks } from "@/src/services/real-service/warehouseStockLoader";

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

  it("handles 3-step transfer, warehouse stocks, and ZONE dish status", async () => {
    const ext = new InventoryExtendedService();
    vi.spyOn(inventoryApi, "shipStockTransfer").mockResolvedValue({
      ok: true,
      data: {
        id: "tr-1",
        document_no: "KDS-001",
        source_warehouse_id: "wh-main",
        dest_warehouse_id: "wh-zone",
        status: "IN_TRANSIT",
        requested_by: "kds-1",
        requested_at: "2026-12-08T10:00:00Z",
        lines: [],
      },
    });
    vi.spyOn(inventoryApi, "receiveStockTransfer").mockResolvedValue({
      ok: true,
      data: {
        id: "tr-1",
        document_no: "KDS-001",
        source_warehouse_id: "wh-main",
        dest_warehouse_id: "wh-zone",
        status: "RECEIVED",
        requested_by: "kds-1",
        requested_at: "2026-12-08T10:00:00Z",
        lines: [],
      },
    });
    vi.spyOn(inventoryApi, "listStock").mockImplementation(async (params) => ({
      ok: true,
      data:
        params?.warehouse_id === "wh-main"
          ? [
              {
                warehouse_id: "wh-main",
                ingredient_id: "ing-1",
                physical: "20.0",
                reserved: "0",
                available: "20.0",
              },
            ]
          : [
              {
                warehouse_id: "wh-zone",
                ingredient_id: "ing-1",
                physical: "0.0",
                reserved: "0",
                available: "0.0",
              },
            ],
    }));

    const shipped = await ext.shipStockTransfer("tr-1");
    expect(shipped.ok).toBe(true);
    const received = await ext.receiveStockTransfer("tr-1");
    expect(received.ok).toBe(true);

    const rows = await loadWarehouseStocks(
      [
        {
          id: "wh-main",
          branch_id: "br-1",
          name: "Kho Chinh",
          warehouse_type: "MAIN",
          parent_warehouse_id: null,
          is_default: true,
        },
        {
          id: "wh-zone",
          branch_id: "br-1",
          name: "Kho Bep",
          warehouse_type: "ZONE",
          parent_warehouse_id: "wh-main",
          is_default: false,
        },
      ],
      [
        {
          id: "ing-1",
          name: "Nuoc lau",
          unit: "l",
          unit_cost: 50000,
          min_stock_level: 5,
        },
      ],
      true,
    );
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.warehouseId === "wh-zone")?.availableQuantity).toBe(0);

    const depleted = resolveDishZoneStatus(
      { isAvailable: true },
      {
        id: "av-1",
        branchId: "br-1",
        shiftDate: "2026-12-08",
        menuItemId: "dish-1",
        maxServings: 0,
        mainMaxServings: 10,
        isLowStock: true,
        needsReplenishment: true,
        isAvailable: false,
        limitingIngredientId: "ing-1",
      },
    );
    expect(depleted.canOrder).toBe(false);
    expect(depleted.tone).toBe("out");

    const replenished = resolveDishZoneStatus(
      { isAvailable: true },
      {
        id: "av-1",
        branchId: "br-1",
        shiftDate: "2026-12-08",
        menuItemId: "dish-1",
        maxServings: 8,
        mainMaxServings: 2,
        isLowStock: false,
        needsReplenishment: false,
        isAvailable: true,
        limitingIngredientId: "ing-1",
      },
    );
    expect(replenished.canOrder).toBe(true);
    expect(replenished.tone).toBe("ok");
  });

  it("maps restaurant SKU, many-to-1 supplier SKUs, PO SKU, and stocktake", async () => {
    const ing = convertApiIngredient({
      id: "ing-1",
      sku: "NVL-BO-001",
      name: "Ba chi bo My",
      unit: "kg",
      unit_cost: 300000,
    });
    expect(ing.sku).toBe("NVL-BO-001");

    const map1 = convertApiSupplierSku({
      id: "map-1",
      supplier_id: "sup-1",
      ingredient_id: "ing-1",
      supplier_sku: "NCC1-BO",
      supplier_item_name: "Alpha Beef",
    });
    const map2 = convertApiSupplierSku({
      id: "map-2",
      supplier_id: "sup-2",
      ingredient_id: "ing-1",
      supplier_sku: "NCC2-BEEF",
    });
    expect(findSavedSupplierSku([map1, map2], "sup-1", "ing-1")).toBe("NCC1-BO");
    expect(findSavedSupplierSku([map1, map2], "sup-2", "ing-1")).toBe("NCC2-BEEF");
    expect(findSavedSupplierSku([map1, map2], "sup-3", "ing-1")).toBe("");

    const grouped = groupSupplierSkusByIngredient(
      [map1, map2],
      [
        { id: "sup-1", name: "NCC Alpha" },
        { id: "sup-2", name: "NCC Beta" },
      ],
    );
    expect(grouped.get("ing-1")).toHaveLength(2);

    const createPoSpy = vi.spyOn(inventoryOpsApi, "createPurchaseOrder").mockResolvedValue({
      ok: true,
      data: {
        id: "po-sku-1",
        branch_id: "br-1",
        supplier_id: "sup-1",
        status: "PENDING",
        created_at: "2026-12-08T10:00:00Z",
        lines: [
          {
            ingredient_id: "ing-1",
            ingredient_name: "Ba chi bo My",
            supplier_sku: "NCC1-BO",
            unit: "kg",
            ordered_qty: 5,
            received_qty: 0,
            unit_cost: 290000,
          },
        ],
      },
    });
    vi.spyOn(inventoryApi, "listIngredients").mockResolvedValue({
      ok: true,
      data: [
        {
          id: "ing-1",
          sku: "NVL-BO-001",
          name: "Ba chi bo My",
          unit: "kg",
          unit_cost: 300000,
        },
      ],
    });

    const poRes = await inventoryService.createPurchaseOrder({
      branchId: "br-1",
      supplierId: "sup-1",
      orderDate: "2026-12-08",
      expectedDate: "2026-12-09",
      note: "",
      lines: [
        {
          ingredientId: "ing-1",
          supplierSku: "NCC1-BO",
          orderedQty: 5,
          unitCost: 290000,
        },
      ],
    });
    expect(poRes.ok).toBe(true);
    expect(createPoSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [expect.objectContaining({ supplier_sku: "NCC1-BO" })],
      }),
    );

    const convertedPo = convertApiPurchaseOrder(
      {
        id: "po-sku-1",
        branch_id: "br-1",
        supplier_id: "sup-1",
        status: "PENDING",
        created_at: "2026-12-08T10:00:00Z",
        lines: [
          {
            ingredient_id: "ing-1",
            ingredient_name: "Ba chi bo My",
            supplier_sku: "NCC1-BO",
            unit: "kg",
            ordered_qty: 5,
            unit_cost: 290000,
          },
        ],
      },
      "NCC Alpha",
    );
    expect(convertedPo.lines[0]?.supplierSku).toBe("NCC1-BO");

    const stocktake = convertApiStocktake(
      {
        id: "st-1",
        warehouse_id: "wh-1",
        counted_by: "Manager",
        counted_at: "2026-12-08T18:00:00Z",
        total_items: 1,
        discrepancy_count: 1,
        summary: "1 mat hang hao hut",
        snapshot_json: [],
        counts_json: [
          {
            ingredient_id: "ing-1",
            ingredient_sku: "NVL-BO-001",
            ingredient_name: "Ba chi bo My",
            unit: "kg",
            book_quantity: "10",
            counted_quantity: "8.5",
            manual_loss_quantity: "0",
            variance: "-1.5",
            unit_cost: "300000",
            loss_quantity: "1.5",
            loss_value: "450000.00",
            suppliers: [
              { supplier_id: "sup-1", supplier_name: "NCC Alpha", supplier_sku: "NCC1-BO" },
              { supplier_id: "sup-2", supplier_name: "NCC Beta", supplier_sku: "NCC2-BEEF" },
            ],
          },
        ],
        shrinkage_value: "450000.00",
        shrinkage_alert_triggered: false,
        closed_by: "Manager",
        closed_at: "2026-12-08T18:05:00Z",
        status: "CLOSED",
      },
      "br-1",
    );
    expect(stocktake.shrinkageValue).toBe(450000);
    expect(stocktake.counts).toHaveLength(1);
    expect(stocktake.counts?.[0]?.ingredientSku).toBe("NVL-BO-001");
    expect(stocktake.counts?.[0]?.lossValue).toBe(450000);
    expect(stocktake.counts?.[0]?.suppliers).toHaveLength(2);
  });
});
