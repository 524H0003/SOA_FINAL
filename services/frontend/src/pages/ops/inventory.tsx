import { InventoryMainView } from "@/src/components/inventory/sub/InventoryMainView";
import { useInventoryController } from "@/src/components/inventory/sub/useInventoryController";

/**
 * Inventory, Procurement (PO & Suppliers), Warehouse, BOM Recipe, and
 * End-of-Day Stocktake console aligned with chain F&B operations.
 */
function InventoryPage(): React.JSX.Element {
  const ctrl = useInventoryController();
  return <InventoryMainView ctrl={ctrl} />;
}

export default InventoryPage;
