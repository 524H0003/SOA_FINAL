import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { RestaurantProvider } from "@/src/context/RestaurantContext";
import DocumentationPage from "@/src/pages/docs";
import HomePage from "@/src/pages/index";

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

vi.mock("@/src/services/RealRestaurantService", () => {
  const state = {
        branches: [],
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
        users: [
          {
            id: "USR-ADMIN",
            email: "admin@test.com",
            phone: "0900000000",
            fullName: "Admin User",
            role: "ADMIN" as const,
            bitmask: 255,
            status: "ACTIVE" as const,
          },
        ],
        serviceCalls: [],
        reviews: [],
        activities: [],
    orderSequence: 0,
    activeBranchId: "",
  };
  return {
    restaurantService: {
      loadState: vi.fn().mockResolvedValue(state),
      setActiveBranch: vi.fn(),
      // Other methods will be mocked as needed
    },
    RealRestaurantService: vi.fn(),
  };
});

describe("pages", () => {
  it("renders the home page", () => {
    render(
      <MemoryRouter initialEntries={["/?preview=1"]}>
        <RestaurantProvider>
          <HomePage />
        </RestaurantProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Nhà hàng Lẩu À la carte" }),
    ).toBeInTheDocument();
  });

  it("renders the default service documentation", () => {
    render(<DocumentationPage />);
    expect(screen.getByTestId("swagger")).toHaveTextContent(
      "/api/docs/user-auth/openapi.json",
    );
  });

  it("switches the selected service documentation", () => {
    render(<DocumentationPage />);
    fireEvent.click(screen.getByRole("button", { name: "Order Service" }));
    expect(screen.getByTestId("swagger")).toHaveTextContent(
      "/api/docs/order/openapi.json",
    );
  });
});
