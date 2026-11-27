import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { ShelfLifeService } from "@/src/services/real-service/ShelfLifeService";

/** Minimal failure payload used as the mocked return value. */
const mockSuccess = { ok: true, message: "mock called" };

describe("ShelfLifeService", () => {
  let shelfLifeService: ShelfLifeService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    shelfLifeService = new ShelfLifeService(() => false, () => mockService);
  });

  it("returns failure instead of calling mock for shelf-life rules", async () => {
    const spy = vi
      .spyOn(mockService, "updateIngredientShelfLifeRule")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.updateIngredientShelfLifeRule(
      "ingredient-123",
      24,
      "2024-12-31",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for label config", async () => {
    const spy = vi
      .spyOn(mockService, "updateLabelTemplateConfig")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.updateLabelTemplateConfig({
      headerTitle: "HẠN SỬ DỤNG",
      showTypeBadge: true,
      showStartedAt: true,
      showCreatedBy: true,
      storageNote: "Bảo quản lạnh",
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for prep templates", async () => {
    const spy = vi
      .spyOn(mockService, "upsertPrepTemplate")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.upsertPrepTemplate({
      name: "Prep Template 1",
      sourceIngredientId: "ingredient-123",
      unit: "kg",
      prepShelfLifeHours: 12,
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for opening packages", async () => {
    const spy = vi
      .spyOn(mockService, "openIngredientPackage")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.openIngredientPackage(
      "ingredient-123",
      "BATCH001",
      5,
      "Staff Name",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for prep batch labels", async () => {
    const spy = vi
      .spyOn(mockService, "createPrepBatchLabel")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.createPrepBatchLabel(
      "template-123",
      "BATCH001",
      3,
      "Staff Name",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for disposal reports", async () => {
    const spy = vi
      .spyOn(mockService, "reportLabelForDisposal")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.reportLabelForDisposal(
      "label-123",
      "Expired batch",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for disposal approval", async () => {
    const spy = vi
      .spyOn(mockService, "approveLabelDisposal")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.approveLabelDisposal(
      "label-123",
      "Manager Name",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for waste disposal", async () => {
    const spy = vi
      .spyOn(mockService, "recordWasteDisposal")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.recordWasteDisposal({
      branchId: "branch-1",
      ingredientId: "ingredient-123",
      quantity: 2,
      reasonCategory: "spoilage",
      reasonDetail: "Expired",
      staffName: "Staff Name",
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for customer reviews", async () => {
    const spy = vi
      .spyOn(mockService, "submitCustomerReview")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.submitCustomerReview({
      branchId: "branch-1",
      tableNumber: "T1",
      rating: 5,
      topic: "service",
      comment: "Great service!",
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for label cancellation", async () => {
    const spy = vi
      .spyOn(mockService, "cancelShelfLifeLabelByAdmin")
      .mockResolvedValue(mockSuccess);

    const result = await shelfLifeService.cancelShelfLifeLabelByAdmin(
      "label-123",
      "Admin Name",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
