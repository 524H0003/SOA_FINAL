import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { mockUseRestaurant } = vi.hoisted(() => ({
  mockUseRestaurant: vi.fn(),
}));

vi.mock("@/src/context/RestaurantContext", () => ({
  useRestaurant: () => mockUseRestaurant(),
}));

vi.mock("@/src/components/layout/BackofficeLayout", () => ({
  BackofficeLayout: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));

import CatalogPage from "@/src/pages/ops/catalog";

describe("CatalogPage", () => {
  it("shows a clear empty state when a search has no matching dishes", () => {
    mockUseRestaurant.mockReturnValue({
      state: {
        menuItems: [
          {
            id: "dish-1",
            name: "Lẩu bò",
            category: "Thịt nhúng",
            station: "HOT_POT",
            price: 99000,
            description: "",
            isAvailable: true,
            modifiers: [],
            bom: [],
            recipeSteps: [],
          },
        ],
      },
      currentUser: { role: "ADMIN", bitmask: 4007 },
      refreshState: vi.fn(),
    });

    render(<CatalogPage />);
    fireEvent.change(
      screen.getByPlaceholderText(
        "Nhập tên món ăn cần tìm rồi bấm Tìm kiếm...",
      ),
      { target: { value: "không tồn tại" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm" }));

    expect(
      screen.getByText("Không tìm thấy món ăn phù hợp"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Thử đổi từ khóa tìm kiếm hoặc xóa bộ lọc."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Lẩu bò")).not.toBeInTheDocument();
  });
});
