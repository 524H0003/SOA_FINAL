import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { InventoryService } from "@/src/services/real-service/InventoryService";

/** Minimal failure payload used as the mocked return value. */
const mockSuccess = { ok: true, message: "mock called" };

describe("InventoryService", () => {
  let inventoryService: InventoryService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    inventoryService = new InventoryService(() => false, () => mockService);
  });

  it("returns failure instead of calling mock for supplier creation", async () => {
    const spy = vi.spyOn(mockService, "addSupplier").mockResolvedValue(mockSuccess);

    const result = await inventoryService.addSupplier({
      name: "Supplier A",
      phone: "0123456789",
      category: "food",
      contractCode: "CNTRACT-1",
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for purchase order creation", async () => {
    const spy = vi
      .spyOn(mockService, "createPurchaseOrder")
      .mockResolvedValue(mockSuccess);

    const result = await inventoryService.createPurchaseOrder({
      branchId: "branch-1",
      supplierId: "supplier-1",
      orderDate: "2024-01-01",
      expectedDate: "2024-01-05",
      note: "",
      lines: [],
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for purchase order receipt", async () => {
    const spy = vi
      .spyOn(mockService, "receivePurchaseOrder")
      .mockResolvedValue(mockSuccess);

    const result = await inventoryService.receivePurchaseOrder(
      "po-1",
      new Map<string, number>(),
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for PO cancellation", async () => {
    const spy = vi
      .spyOn(mockService, "cancelPurchaseOrder")
      .mockResolvedValue(mockSuccess);

    const result = await inventoryService.cancelPurchaseOrder("po-1");

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
