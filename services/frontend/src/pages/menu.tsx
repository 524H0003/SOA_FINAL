import { MenuMainView } from "@/src/components/menu/MenuMainView";
import { useMenuController } from "@/src/components/menu/useMenuController";

/**
 * Customer QR table ordering page.
 */
function MenuPage(): React.JSX.Element {
  const ctrl = useMenuController();
  return <MenuMainView ctrl={ctrl} />;
}

export default MenuPage;