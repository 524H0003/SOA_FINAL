import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { render } from "@/components/layout/test-utils";
import { Tabs } from "@/components/ui/tabs";
import { ReportsRevenueTab } from "@/components/reports/ReportsRevenueTab";
import DocumentationPage from "@/src/pages/docs";
import HomePage from "@/src/pages/index";
import LoginPage from "@/src/pages/login";

/** Props for the Swagger UI mock. */
type SwaggerMockProps = {
  /** OpenAPI specification URL. */
  readonly url: string;
};

vi.mock("swagger-ui-react", () => ({
  default: ({ url }: SwaggerMockProps) => (
    <div data-testid="swagger">{url}</div>
  ),
}));

const { mockState, loginMock, matrixMock } = vi.hoisted(() => {
  const adminUser = {
    id: "USR-ADMIN",
    email: "admin@hotpot.vn",
    phone: "0900000000",
    fullName: "Admin User",
    role: "ADMIN" as const,
    bitmask: 4007,
    status: "ACTIVE" as const,
  };
  const state = {
    branches: [
      {
        id: "br-1",
        restaurantId: "rest-1",
        name: "Chi nhánh Quận 1",
        address: "123 Lê Lợi",
        phone: "0900000000",
        isActive: true,
      },
    ],
    tables: [],
    menuItems: [],
    ingredients: [],
    warehouses: [],
    suppliers: [],
    purchaseOrders: [],
    orders: [],
    sessions: [],
    vouchers: [],
    prepTemplates: [],
    shelfLifeLabels: [],
    labelTemplateConfig: undefined,
    stocktakeHistory: [],
    wasteRecords: [],
    users: [adminUser],
    serviceCalls: [],
    reviews: [],
    activities: [],
    orderSequence: 0,
    activeBranchId: "br-1",
  };
  return {
    mockState: state,
    loginMock: vi.fn().mockResolvedValue({
      ok: true,
      message: "OK",
      data: adminUser,
    }),
    matrixMock: vi.fn().mockResolvedValue({
      ok: true,
      message: "OK",
      data: {
        branch_id: "br-1",
        from_date: "2026-11-22",
        to_date: "2026-11-28",
        total_orders: 12,
        total_food_revenue: 6000000,
        total_voucher_discount_cost: 500000,
        total_net_revenue: 5500000,
        total_bom_ingredient_cost: 1925000,
        average_cost_ratio_pct: 35,
        total_gross_profit: 3575000,
        total_tip_pool: 250000,
        daily_rows: [
          {
            report_date: "2026-11-28",
            order_count: 12,
            food_revenue: 6000000,
            voucher_discount_cost: 500000,
            net_revenue: 5500000,
            bom_ingredient_cost: 1925000,
            cost_ratio_pct: 35,
            gross_profit: 3575000,
            tip_pool_total: 250000,
          },
        ],
      },
    }),
  };
});

vi.mock("@/src/services/RealRestaurantService", () => {
  return {
    restaurantService: {
      getState: vi.fn().mockReturnValue(mockState),
      syncState: vi.fn().mockResolvedValue(mockState),
      verifyCurrentSession: vi.fn().mockResolvedValue(null),
      syncPublicState: vi.fn().mockResolvedValue(mockState),
      login: (...args: unknown[]) => loginMock(...args),
      logout: vi.fn().mockResolvedValue(undefined),
      resetDemoData: vi.fn().mockReturnValue(mockState),
      setActiveBranch: vi.fn().mockReturnValue(mockState),
      getRevenueCostMatrix: (...args: unknown[]) => matrixMock(...args),
      getTipPool: vi.fn().mockResolvedValue({ ok: false, message: "n/a" }),
    },
    RealRestaurantService: vi.fn(),
  };
});

describe("pages & upgraded UI", () => {
  it("renders a neutral home hero when no live campaigns exist", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { name: "Khám phá thực đơn" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Sự kiện sắp diễn ra/i)).not.toBeInTheDocument();
  });

  it("renders the default service documentation", () => {
    render(<DocumentationPage />);
    expect(screen.getByTestId("swagger")).toHaveTextContent(
      "/api/docs/user-auth/openapi.json",
    );
  });

  it("switches the selected service documentation", () => {
    render(<DocumentationPage />);
    fireEvent.click(screen.getByRole("button", { name: "Order" }));
    expect(screen.getByTestId("swagger")).toHaveTextContent(
      "/api/docs/order/openapi.json",
    );
  });

  it("validates LoginPage with accessible aria attributes and focus", async () => {
    render(<LoginPage />);
    const emailInput = screen.getByLabelText("Email nhân sự");
    const passInput = screen.getByLabelText("Mật khẩu");

    expect(emailInput).toHaveAttribute("aria-invalid", "false");
    expect(emailInput).not.toHaveAttribute("aria-describedby");

    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập ca trực/i }));

    await waitFor(() => {
      expect(emailInput).toHaveAttribute("aria-invalid", "true");
    });
    expect(emailInput).toHaveAttribute("aria-describedby", "login-email-error");
    expect(document.activeElement).toBe(emailInput);

    fireEvent.change(emailInput, { target: { value: "admin@hotpot.vn" } });
    fireEvent.change(passInput, { target: { value: "AdminPassword123!" } });
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập ca trực/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith(
        "admin@hotpot.vn",
        "AdminPassword123!",
      );
    });
  });

  it("does not send a KDS-only account to a dashboard redirect", async () => {
    window.history.replaceState({}, "", "/login?redirect=%2Fdashboard");
    loginMock.mockResolvedValueOnce({
      ok: true,
      message: "OK",
      data: {
        id: "USR-KDS",
        email: "kitchen@hotpot.vn",
        phone: "0900000001",
        fullName: "Bếp trưởng",
        role: "KITCHEN",
        bitmask: 17,
        status: "ACTIVE",
      },
    });

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText("Email nhân sự"), {
      target: { value: "kitchen@hotpot.vn" },
    });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), {
      target: { value: "KitchenPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập ca trực/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe("/kitchen");
    });
    window.history.replaceState({}, "", "/");
  });

  it("renders UC-040 Revenue Matrix with Tip Pool and responsive table", async () => {
    render(
      <Tabs defaultValue="revenue">
        <ReportsRevenueTab
          branchId="br-1"
          shiftRevenue={0}
          paidOrdersCount={0}
        />
      </Tabs>,
    );

    await waitFor(() => {
      expect(matrixMock).toHaveBeenCalled();
    });

    const region = await screen.findByRole("region", {
      name: /Chi tiết Doanh thu thuần, Giá vốn BOM và Quỹ Tip theo ngày/i,
    });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(screen.getByText(/Quỹ Tiền Tip \(Tách biệt\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/35\.0%/)).toHaveLength(2);
  });
});
