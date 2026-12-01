import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import KitchenRecipeSection from "@/components/kitchen/KitchenRecipeSection";
import { render } from "@/components/layout/test-utils";
import type { MenuItem } from "@/src/types/restaurant";

const dish: MenuItem = {
  id: "dish-1",
  category: "Nước lẩu",
  station: "HOT_POT",
  name: "Lẩu AUTO_TEST",
  description: "Nước lẩu mẫu",
  price: 99000,
  isAvailable: true,
  modifiers: [],
  bom: [],
  recipeSteps: ["Nấu theo định lượng chuẩn."],
};

describe("KitchenRecipeSection", () => {
  it("opens the selected dish editor and saves through the upsert callback", async () => {
    const onUpsertDishRecipe = vi.fn().mockResolvedValue(true);

    render(
      <KitchenRecipeSection
        isAdmin
        menuItems={[dish]}
        ingredientPool={[]}
        onUpsertDishRecipe={onUpsertDishRecipe}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Sửa/i }));
    const nameInput = await screen.findByLabelText("Tên món ăn");
    fireEvent.change(nameInput, { target: { value: "Lẩu đã cập nhật" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Lưu công thức & BOM" }),
    );

    await waitFor(() => {
      expect(onUpsertDishRecipe).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "dish-1",
          name: "Lẩu đã cập nhật",
        }),
      );
    });
  });
});
