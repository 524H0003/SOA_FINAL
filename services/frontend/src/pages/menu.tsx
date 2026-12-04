import { MenuMainView } from "@/src/components/menu/MenuMainView";
import { useMenuController } from "@/src/components/menu/useMenuController";
import { useRestaurant } from "@/src/context/RestaurantContext";

/**
 * Customer QR table ordering page.
 */
function MenuPage(): React.JSX.Element {
  const { isSessionReady } = useRestaurant();
  const ctrl = useMenuController();
  if (!isSessionReady) {
    return <div className="min-h-screen bg-background" />;
  }
  return <MenuMainView ctrl={ctrl} />;
}

export default MenuPage;