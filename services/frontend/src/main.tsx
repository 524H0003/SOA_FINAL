import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useRoutes } from "react-router-dom";
import routes from "~react-pages";

import { TooltipProvider } from "@/components/ui/tooltip";
import { AppToaster } from "@/src/components/layout/PillToaster";
import { RestaurantProvider } from "@/src/context/RestaurantContext";
import "./index.css";

/** Application root router rendering file-based routes inside suspense boundary. */
function App(): React.JSX.Element {
  return <Suspense fallback={null}>{useRoutes(routes)}</Suspense>;
}

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <TooltipProvider>
        <RestaurantProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
          <AppToaster />
        </RestaurantProvider>
      </TooltipProvider>
    </StrictMode>,
  );
}
