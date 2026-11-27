import { beforeEach, describe, expect, it } from "vitest";
import { InventoryService } from "@/src/services/real-service/InventoryService";

describe("InventoryService", () => {
  let inventoryService: InventoryService;

  beforeEach(() => {
    inventoryService = new InventoryService();
  });

  it("returns failure for supplier creation (not implemented)", async () => {
    const result = await inventoryService.addSupplier({
      name: "Supplier A",
      phone: "0123456789",
      category: "food",
      contractCode: "CNTRACT-1",
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for purchase order creation (not implemented)", async () => {
    const result = await inventoryService.createPurchaseOrder({
      branchId: "branch-1",
      supplierId: "supplier-1",
      orderDate: "2024-01-01",
      expectedDate: "2024-01-05",
      note: "",
      lines: [],
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for purchase order receipt (not implemented)", async () => {
    const result = await inventoryService.receivePurchaseOrder(
      "po-1",
      new Map<string, number>(),
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for PO cancellation (not implemented)", async () => {
    const result = await inventoryService.cancelPurchaseOrder("po-1");

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
