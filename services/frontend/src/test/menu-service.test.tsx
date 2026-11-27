import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { MenuService } from "@/src/services/real-service/MenuService";
import { inventoryApi } from "@/src/services/api";

describe("MenuService", () => {
  let menuService: MenuService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    menuService = new MenuService(() => false, () => mockService);
  });

  it("reports a failed BOM recipe write instead of claiming success", async () => {
    vi.spyOn(inventoryApi, "listRecipes").mockResolvedValue({
      ok: true,
      data: { items: [], total: 0 },
    });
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
});
