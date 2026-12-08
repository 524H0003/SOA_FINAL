import { InventoryShelfLifeSection } from "@/src/components/inventory/InventoryShelfLifeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

/**
 * Standalone Shelf-Life Governance & Thermal Label Configuration page:
 *
 * - Primary NCC expiry dates, post-open ingredient hours & prep standards
 * - Thermal label layout & content designer for Admin/HTTT
 */
function ShelfLifeManagementPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();
  const isAdmin = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.SHELF_LIFE_CONFIG,
  );

  const isManager = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );

  const branchWarehouseIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === state.activeBranchId)
      .map((w) => w.id),
  );
  const matchedIngredients = state.ingredients.filter((i) =>
    branchWarehouseIds.has(i.warehouseId),
  );
  const branchIngredients =
    matchedIngredients.length > 0 ? matchedIngredients : state.ingredients;

  return (
    <BackofficeLayout
      sectionTitle="Kiểm soát Date"
      anyOfMask={PERMISSIONS.INVENTORY_MAN | PERMISSIONS.SHELF_LIFE_CONFIG}
    >
      <PageContainer>
        <InventoryShelfLifeSection
          isAdmin={isAdmin}
          branchIngredients={branchIngredients}
          suppliers={state.suppliers}
          prepTemplates={state.prepTemplates}
          shelfLifeLabels={state.shelfLifeLabels}
          canApproveDisposal={isManager}
          actorName={currentUser?.fullName ?? "Quản lý / Admin"}
          onRefreshLabels={refreshState}
          labelTemplateConfig={state.labelTemplateConfig}
          onUpdatePostOpenHours={async (
            ingId,
            hrs,
            primaryExpiryDate,
            storageCondition,
            extra,
          ) => {
            const res = await restaurantService.updateIngredientShelfLifeRule(
              ingId,
              hrs,
              primaryExpiryDate,
              storageCondition,
              extra,
            );
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            toast.success(res.message);
            refreshState();
          }}
          onUpsertPrepTemplate={async (payload) => {
            const res = await restaurantService.upsertPrepTemplate(payload);
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            toast.success(res.message);
            refreshState();
          }}
          onSaveLabelTemplateConfig={async (config) => {
            const res =
              await restaurantService.updateLabelTemplateConfig(config);
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            toast.success(res.message);
            refreshState();
          }}
        />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default ShelfLifeManagementPage;
