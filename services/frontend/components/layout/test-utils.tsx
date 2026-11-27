/** Test render helper that supplies the providers used by the app. */
import type { ReactElement, ReactNode } from "react";
import { render as baseRender, type RenderOptions } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { RestaurantProvider } from "@/src/context/RestaurantContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppToaster } from "@/components/layout/PillToaster";

const AllTheProviders = ({ children }: { children: ReactNode }) => (
  <TooltipProvider>
    <RestaurantProvider>
      <BrowserRouter>{children}</BrowserRouter>
      <AppToaster />
    </RestaurantProvider>
  </TooltipProvider>
);

export const render = (
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) => baseRender(ui, { wrapper: AllTheProviders, ...options });
