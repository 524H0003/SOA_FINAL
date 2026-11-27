import { TooltipProvider } from "@/components/ui/tooltip";
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useRoutes } from "react-router-dom";
import routes from "~react-pages";
import { RestaurantProvider } from "./context/RestaurantContext";
import { AppToaster } from "../components/layout/PillToaster";
import "./index.css";

/** Root application component. */
function App() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      {useRoutes(routes)}
    </Suspense>
  )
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
