import { Navigate } from "react-router-dom";

import { useRestaurant } from "@/src/context/RestaurantContext";

/**
 * Legacy `/dashboard` route redirects directly to the user's primary
 * authorized workspace (`/kitchen`, `/promotions`, or `/pos`).
 */
function DashboardPage(): React.JSX.Element {
  const { currentUser } = useRestaurant();
  const target =
    currentUser?.role === "KITCHEN"
      ? "/kitchen"
      : currentUser?.role === "MARKETING"
        ? "/ops/promotions"
        : "/ops/pos";

  return <Navigate to={target} replace />;
}

export default DashboardPage;
