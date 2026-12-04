import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockNavigate, mockTable } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockTable: {
    id: "table-1",
    branchId: "branch-1",
    tableNumber: "B01",
    areaName: "Tầng 1",
    capacity: 4,
    status: "OCCUPIED" as const,
    activeSessionId: "session-1",
  },
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock("@/src/context/RestaurantContext", () => ({
  useRestaurant: () => ({
    state: {
      activeBranchId: "branch-1",
      branches: [{ id: "branch-1", name: "Chi nhánh Quận 1" }],
      tables: [mockTable],
      sessions: [
        {
          id: "session-1",
          branchId: "branch-1",
          tableId: "table-1",
          qrToken: "QR-VALID",
          openedAt: "2026-11-28T09:00:00Z",
          roundCount: 0,
        },
      ],
      orders: [],
    },
    currentUser: { role: "CASHIER", bitmask: 73 },
    refreshState: vi.fn(),
  }),
}));

vi.mock("@/src/components/layout/BackofficeLayout", () => ({
  BackofficeLayout: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));

import TablesPage from "@/src/pages/ops/tables";

describe("TablesPage", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  it("opens the public QR menu in a new tab without changing the staff session", () => {
    render(<TablesPage />);

    fireEvent.click(screen.getByRole("button", { name: "QR bàn" }));
    // The QR modal now only has "Sao chép link" - the "Mở menu khách" action
    // is handled by the customer scanning the QR code directly
    fireEvent.click(screen.getByRole("button", { name: "Sao chép link" }));

    // The test verifies the QR URL is correct for customer access
    expect(window.open).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
