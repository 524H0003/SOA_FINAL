import { TablesDialogs } from "@/src/components/tables/TablesDialogs";
import { TablesFloorView } from "@/src/components/tables/TablesFloorView";
import { useTablesController } from "@/src/components/tables/useTablesController";

/** Dining table management screen. */
function TablesPage(): React.JSX.Element {
  const ctrl = useTablesController();
  return (
    <>
      <TablesFloorView ctrl={ctrl} />
      <TablesDialogs ctrl={ctrl} />
    </>
  );
}

export default TablesPage;
