import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inventoryApi } from "@/src/services/api";
import { MenuService } from "@/src/services/real-service/MenuService";

describe("MenuService", () => {
  let menuService: MenuService;

  beforeEach(() => {
    menuService = new MenuService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reports a failed BOM recipe write instead of claiming success", async () => {
    vi.spyOn(inventoryApi, "createRecipe").mockResolvedValue({
      ok: false,
      error: { status: 500, message: "recipe rejected" },
    });

    const result = await menuService.updateMenuBom("menu-1", [
      {
        ingredientId: "ing-1",
        ingredientName: "Salt",
        baseQuantity: 1,
        unit: "kg",
      },
    ]);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("recipe rejected");
  });

  it("publishes a new active BOM recipe version via inventoryApi (UC-021)", async () => {
    vi.spyOn(inventoryApi, "createRecipe").mockResolvedValue({
      ok: true,
      data: {
        id: "rec-1",
        menu_item_id: "menu-1",
        version: 2,
        is_active: true,
        items: [
          {
            id: "ri-1",
            ingredient_id: "ing-1",
            quantity_per_unit: 0.25,
            unit: "kg",
          },
        ],
      },
    });

    const result = await menuService.updateMenuBom("menu-1", [
      {
        ingredientId: "ing-1",
        ingredientName: "Bò Mỹ",
        baseQuantity: 0.25,
        unit: "kg",
      },
    ]);

    expect(result.ok).toBe(true);
    expect(result.message).toContain("v2");
  });
});
