import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { render } from "@/components/layout/test-utils";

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
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { name: "Đại tiệc Nhúng Lẩu Thượng Hạng" }),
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
