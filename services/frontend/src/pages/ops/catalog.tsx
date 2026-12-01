import { CatalogMainView } from "@/src/components/catalog/CatalogMainView";
import { useCatalogController } from "@/src/components/catalog/useCatalogController";

/**
 * Branch and Menu management page.
 */
function CatalogPage(): React.JSX.Element {
  const ctrl = useCatalogController();
  return <CatalogMainView ctrl={ctrl} />;
}

export default CatalogPage;