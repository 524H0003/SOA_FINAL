import { beforeEach, describe, expect, it, vi } from "vitest";

const render = vi.fn();
const createRoot = vi.fn(() => ({ render }));

vi.mock("react-dom/client", () => ({ createRoot }));
vi.mock("react-router-dom", () => ({
  BrowserRouter: ({ children }: React.PropsWithChildren) => children,
  useRoutes: vi.fn(() => null),
}));
vi.mock("~react-pages", () => ({ default: [] }));

describe("application entry", () => {
  beforeEach(() => {
    vi.resetModules();
    render.mockClear();
    document.body.innerHTML = '<div id="root"></div>';
  });

  it("mounts the application into the root element", async () => {
    await import("@/src/main");
    expect(createRoot).toHaveBeenCalled();
    expect(render).toHaveBeenCalled();
  });
});
