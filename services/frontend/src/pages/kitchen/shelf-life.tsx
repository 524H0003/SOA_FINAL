import { KitchenShelfLifeSection } from "@/src/components/kitchen/KitchenShelfLifeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Kitchen physical thermal label printing page for opened raw ingredients and
 * semi-finished prep batches.
 */
function KitchenShelfLifePage(): React.JSX.Element {
  const { state } = useRestaurant();

  const branchWarehouseIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === state.activeBranchId)
      .map((w) => w.id),
  );
  const branchIngredients =
    branchWarehouseIds.size > 0
      ? state.ingredients.filter((i) => branchWarehouseIds.has(i.warehouseId))
      : state.ingredients;

  return (
    <BackofficeLayout
      sectionTitle="In tem Date"
      requiredBit={PERMISSIONS.ORDER_PROCESS}
    >
      <PageContainer>
        <KitchenShelfLifeSection
          branchIngredients={branchIngredients}
          suppliers={state.suppliers}
          prepTemplates={state.prepTemplates}
          shelfLifeLabels={state.shelfLifeLabels}
          labelTemplateConfig={state.labelTemplateConfig}
        />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default KitchenShelfLifePage;
