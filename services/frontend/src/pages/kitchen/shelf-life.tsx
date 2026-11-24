import {
  KitchenShelfLifeSection,
} from "@/src/components/kitchen/KitchenShelfLifeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Kitchen thermal label printing page for opened raw ingredients and
 * semi-finished prep batches.
 */
function KitchenShelfLifePage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const branchWarehouseIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === state.activeBranchId)
      .map((w) => w.id),
  );
  const branchIngredients = state.ingredients.filter((i) =>
    branchWarehouseIds.has(i.warehouseId),
  );
  const branchLabels = state.shelfLifeLabels.filter(
    (l) => l.branchId === state.activeBranchId,
  );

  return (
    <BackofficeLayout
      sectionTitle="In tem Date"
      requiredBit={PERMISSIONS.ORDER_PROCESS}
    >
      <PageContainer>
        <KitchenShelfLifeSection
          branchIngredients={branchIngredients}
          prepTemplates={state.prepTemplates}
          branchLabels={branchLabels}
          labelTemplateConfig={state.labelTemplateConfig}
          onOpenPackage={(ingId, qtyLabel, deductQty) => {
            const res = restaurantService.openIngredientPackage(
              ingId,
              qtyLabel,
              deductQty,
              currentUser?.fullName ?? "Bếp trưởng",
            );
            if (!res.ok || !res.data) {
              return { ok: false, message: res.message };
            }
            refreshState();
            return { ok: true, label: res.data };
          }}
          onCreatePrepBatch={(tplId, qtyLabel, deductQty) => {
            const res = restaurantService.createPrepBatchLabel(
              tplId,
              qtyLabel,
              deductQty,
              currentUser?.fullName ?? "Bếp trưởng",
            );
            if (!res.ok || !res.data) {
              return { ok: false, message: res.message };
            }
            refreshState();
            return { ok: true, label: res.data };
          }}
        />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default KitchenShelfLifePage;
