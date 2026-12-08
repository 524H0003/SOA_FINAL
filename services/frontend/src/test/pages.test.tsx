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

describe("pages", () => {
  it("renders the home page", () => {
    render(
      <MemoryRouter>
        <RestaurantProvider>
          <HomePage />
        </RestaurantProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Nhà hàng Lẩu À la carte" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Đêm nhạc Acoustic & Múa mì trực tiếp"),
    ).not.toBeInTheDocument();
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
