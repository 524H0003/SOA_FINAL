import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockNavigate, mockSwitchDemoRole, mockTable } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockSwitchDemoRole: vi.fn(),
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
      tables: [],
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
    switchDemoRole: mockSwitchDemoRole,
  }),
}));

vi.mock("@/components/layout/BackofficeLayout", () => ({
  BackofficeLayout: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/components/tables/TableManagementDialogs", () => ({
  TableManagementDialogs: ({
    onPreviewCustomerQr,
  }: {
    onPreviewCustomerQr: (table: typeof mockTable) => void;
  }) => (
    <button onClick={() => onPreviewCustomerQr(mockTable)}>Preview QR</button>
  ),
}));

import TablesPage from "@/src/pages/tables";

describe("TablesPage", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockSwitchDemoRole.mockClear();
  });

  it("navigates to the public QR menu before signing out the staff user", () => {
    render(<TablesPage />);

    fireEvent.click(screen.getByRole("button", { name: "Preview QR" }));

    expect(mockNavigate).toHaveBeenCalledWith("/menu?t=QR-VALID");
    expect(mockSwitchDemoRole).toHaveBeenCalledWith("CUSTOMER");
    expect(mockNavigate.mock.invocationCallOrder[0]).toBeLessThan(
      mockSwitchDemoRole.mock.invocationCallOrder[0],
    );
  });
});
