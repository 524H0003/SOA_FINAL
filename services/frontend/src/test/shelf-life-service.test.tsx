import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inventoryApi, inventoryOpsApi, restaurantApi } from "@/src/services/api";
import { ShelfLifeService } from "@/src/services/real-service/ShelfLifeService";

const SAMPLE_LABEL = {
  id: "lbl-1",
  branch_id: "br-1",
  label_type: "RAW_OPENED",
  ingredient_id: "ing-1",
  item_name: "Thịt bò Mỹ",
  batch_qty_label: "1 khay",
  deduct_stock_qty: 0.5,
  unit: "kg",
  started_at: "2026-11-28T08:00:00Z",
  effective_expiry_at: "2026-11-30T08:00:00Z",
  status: "ACTIVE",
  created_by: "Bếp trưởng",
};

describe("ShelfLifeService", () => {
  let shelfLifeService: ShelfLifeService;

  beforeEach(() => {
    shelfLifeService = new ShelfLifeService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("updates shelf-life rules, label layout, and prep templates (UC-039)", async () => {
    vi.spyOn(inventoryOpsApi, "updateShelfLifeRule").mockResolvedValue({
      ok: true,
      data: { updated: true },
    });
    vi.spyOn(inventoryApi, "getIngredient").mockResolvedValue({
      ok: true,
      data: {
        id: "ing-1",
        name: "Thịt bò Mỹ",
        unit: "kg",
        unit_cost: 280000,
        opened_shelf_life_hours: 24,
      },
    });
    vi.spyOn(inventoryOpsApi, "updateLabelTemplateConfig").mockResolvedValue({
      ok: true,
      data: { updated: true },
    });
    vi.spyOn(inventoryOpsApi, "createPrepTemplate").mockResolvedValue({
      ok: true,
      data: {
        id: "tpl-1",
        name: "Nước lẩu Thái",
        source_ingredient_id: "ing-1",
        unit: "lít",
        prep_shelf_life_hours: 12,
      },
    });

    const ruleRes = await shelfLifeService.updateIngredientShelfLifeRule(
      "ing-1",
      24,
      "2026-12-31",
    );
    expect(ruleRes.ok).toBe(true);

    const cfgRes = await shelfLifeService.updateLabelTemplateConfig({
      headerTitle: "LẨU À LA CARTE",
      showTypeBadge: true,
      showStartedAt: true,
      showCreatedBy: true,
      storageNote: "0-4C",
    });
    expect(cfgRes.ok).toBe(true);

    const tplRes = await shelfLifeService.upsertPrepTemplate({
      name: "Nước lẩu Thái",
      sourceIngredientId: "ing-1",
      unit: "lít",
      prepShelfLifeHours: 12,
    });
    expect(tplRes.ok).toBe(true);
    expect(tplRes.data?.id).toBe("tpl-1");
  });

  it("creates, reports, approves, and cancels shelf-life labels (UC-039)", async () => {
    vi.spyOn(inventoryOpsApi, "openPackageLabel").mockResolvedValue({
      ok: true,
      data: SAMPLE_LABEL,
    });
    vi.spyOn(inventoryOpsApi, "createPrepBatchLabel").mockResolvedValue({
      ok: true,
      data: { ...SAMPLE_LABEL, id: "lbl-2", label_type: "PREP_BATCH" },
    });
    vi.spyOn(inventoryOpsApi, "reportLabelForDisposal").mockResolvedValue({
      ok: true,
      data: { ...SAMPLE_LABEL, status: "PENDING_DISPOSAL" },
    });
    vi.spyOn(inventoryOpsApi, "approveLabelDisposal").mockResolvedValue({
      ok: true,
      data: { ...SAMPLE_LABEL, status: "DISPOSED" },
    });
    vi.spyOn(inventoryOpsApi, "cancelLabel").mockResolvedValue({
      ok: true,
      data: { ...SAMPLE_LABEL, status: "CANCELLED" },
    });

    expect(
      (
        await shelfLifeService.openIngredientPackage(
          "ing-1",
          "1 khay",
          0.5,
          "Bếp trưởng",
        )
      ).ok,
    ).toBe(true);
    expect(
      (
        await shelfLifeService.createPrepBatchLabel(
          "tpl-1",
          "1 nồi",
          2,
          "Bếp trưởng",
        )
      ).data?.labelType,
    ).toBe("PREP_BATCH");
    expect(
      (await shelfLifeService.reportLabelForDisposal("lbl-1", "Hết hạn")).data
        ?.status,
    ).toBe("PENDING_DISPOSAL");
    expect(
      (await shelfLifeService.approveLabelDisposal("lbl-1", "Quản lý")).data
        ?.status,
    ).toBe("DISPOSED");
    expect(
      (await shelfLifeService.cancelShelfLifeLabelByAdmin("lbl-1", "Admin")).ok,
    ).toBe(true);
  });

  it("records waste disposals (UC-040) and customer reviews (UC-042)", async () => {
    vi.spyOn(inventoryOpsApi, "recordWasteDisposal").mockResolvedValue({
      ok: true,
      data: {
        id: "wst-1",
        branch_id: "br-1",
        ingredient_id: "ing-1",
        quantity: 2,
        reason_category: "Hư hỏng",
        reason_detail: "Quá hạn",
        created_by: "Quản lý",
        created_at: "2026-11-28T11:00:00Z",
      },
    });
    vi.spyOn(restaurantApi, "createReview").mockResolvedValue({
      ok: true,
      data: {
        id: "rev-1",
        branch_id: "br-1",
        table_number: "B02",
        rating: 5,
        topic: "Món ăn",
        comment: "Nước lẩu rất ngon!",
        created_at: "2026-11-28T12:00:00Z",
      },
    });

    const waste = await shelfLifeService.recordWasteDisposal({
      branchId: "br-1",
      ingredientId: "ing-1",
      quantity: 2,
      reasonCategory: "Hư hỏng",
      reasonDetail: "Quá hạn",
      staffName: "Quản lý",
    });
    expect(waste.ok).toBe(true);
    expect(waste.data?.id).toBe("wst-1");

    const review = await shelfLifeService.submitCustomerReview({
      branchId: "br-1",
      tableNumber: "B02",
      rating: 5,
      topic: "Món ăn",
      comment: "Nước lẩu rất ngon!",
    });
    expect(review.ok).toBe(true);
    expect(review.data?.rating).toBe(5);
  });
});
