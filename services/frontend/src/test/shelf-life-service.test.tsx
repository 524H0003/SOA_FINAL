import { beforeEach, describe, expect, it } from "vitest";
import { ShelfLifeService } from "@/src/services/real-service/ShelfLifeService";

describe("ShelfLifeService", () => {
  let shelfLifeService: ShelfLifeService;

  beforeEach(() => {
    shelfLifeService = new ShelfLifeService();
  });

  it("returns failure for shelf-life rules (not implemented)", async () => {
    const result = await shelfLifeService.updateIngredientShelfLifeRule(
      "ingredient-123",
      24,
      "2024-12-31",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for label config (not implemented)", async () => {
    const result = await shelfLifeService.updateLabelTemplateConfig({
      headerTitle: "HẠN SỬ DỤNG",
      showTypeBadge: true,
      showStartedAt: true,
      showCreatedBy: true,
      storageNote: "Bảo quản lạnh",
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for prep templates (not implemented)", async () => {
    const result = await shelfLifeService.upsertPrepTemplate({
      name: "Prep Template 1",
      sourceIngredientId: "ingredient-123",
      unit: "kg",
      prepShelfLifeHours: 12,
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for opening packages (not implemented)", async () => {
    const result = await shelfLifeService.openIngredientPackage(
      "ingredient-123",
      "BATCH001",
      5,
      "Staff Name",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for prep batch labels (not implemented)", async () => {
    const result = await shelfLifeService.createPrepBatchLabel(
      "template-123",
      "BATCH001",
      3,
      "Staff Name",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for disposal reports (not implemented)", async () => {
    const result = await shelfLifeService.reportLabelForDisposal(
      "label-123",
      "Expired batch",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for disposal approval (not implemented)", async () => {
    const result = await shelfLifeService.approveLabelDisposal(
      "label-123",
      "Manager Name",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for waste disposal (not implemented)", async () => {
    const result = await shelfLifeService.recordWasteDisposal({
      branchId: "branch-1",
      ingredientId: "ingredient-123",
      quantity: 2,
      reasonCategory: "spoilage",
      reasonDetail: "Expired",
      staffName: "Staff Name",
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for customer reviews (not implemented)", async () => {
    const result = await shelfLifeService.submitCustomerReview({
      branchId: "branch-1",
      tableNumber: "T1",
      rating: 5,
      topic: "service",
      comment: "Great service!",
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for label cancellation (not implemented)", async () => {
    const result = await shelfLifeService.cancelShelfLifeLabelByAdmin(
      "label-123",
      "Admin Name",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
