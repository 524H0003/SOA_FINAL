import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { render } from "@/components/layout/test-utils";
import { LabelTemplateTab } from "@/components/inventory/InventoryShelfLifeLabelTab";

describe("thermal label preview", () => {
  it("shows an empty state instead of fabricated ingredient data", () => {
    render(<LabelTemplateTab branchIngredients={[]} />);

    expect(
      screen.getByText("Chưa có nguyên liệu tại chi nhánh để xem trước tem."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Tôm sú tươi sống")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Trần Thanh Tâm|Nhân viên đăng nhập/),
    ).not.toBeInTheDocument();
  });

  it("does not invent opened or expiry timestamps for a real ingredient", () => {
    render(
      <LabelTemplateTab
        branchIngredients={[
          {
            id: "ingredient-1",
            warehouseId: "warehouse-1",
            name: "Rau cải",
            unit: "kg",
            physical: 5,
            hold: 0,
            consumedToday: 0,
            minThreshold: 1,
            openedShelfLifeHours: 48,
          },
        ]}
      />,
    );

    expect(screen.getByText("Rau cải")).toBeInTheDocument();
    expect(screen.getByText("Chưa ghi nhận")).toBeInTheDocument();
    expect(screen.getByText("Chưa thiết lập")).toBeInTheDocument();
  });
});
