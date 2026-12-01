import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { addBranchMock } = vi.hoisted(() => ({
  addBranchMock: vi.fn(),
}));

vi.mock("@/src/context/RestaurantContext", () => ({
  useRestaurant: () => ({
    state: {
      branches: [],
      orders: [],
      purchaseOrders: [],
      stocktakeHistory: [],
    },
    currentUser: { role: "ADMIN", bitmask: 4007 },
    refreshState: vi.fn(),
  }),
}));

vi.mock("@/src/components/layout/BackofficeLayout", () => ({
  BackofficeLayout: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/src/services/RealRestaurantService", () => ({
  restaurantService: {
    addBranch: (...args: unknown[]) => addBranchMock(...args),
    toggleBranchActive: vi.fn(),
    deleteBranch: vi.fn(),
  },
}));

import BranchesPage from "@/src/pages/ops/branches";

describe("BranchesPage", () => {
  it("shows backend validation details under the matching field", async () => {
    addBranchMock.mockResolvedValue({
      ok: false,
      message: "Request validation failed",
      fieldErrors: { phone: "Số điện thoại không hợp lệ." },
    });

    render(<BranchesPage />);
    fireEvent.click(screen.getByRole("button", { name: "Thêm chi nhánh" }));
    fireEvent.change(screen.getByLabelText("Tên chi nhánh"), {
      target: { value: "AUTO_TEST_branch" },
    });
    fireEvent.change(screen.getByLabelText("Số điện thoại"), {
      target: { value: "0900000000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu chi nhánh" }));

    expect(
      await screen.findByText("Số điện thoại không hợp lệ."),
    ).toBeVisible();
    expect(screen.getByLabelText("Số điện thoại")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Tên chi nhánh")).toHaveAttribute(
      "aria-invalid",
      "false",
    );
  });
});
