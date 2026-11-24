import {
  InventoryShelfLifeSection,
} from "@/src/components/inventory/InventoryShelfLifeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

/**
 * Standalone Shelf-Life Governance & Date Tracking page on the Sidebar.
 * Managers monitor active labels; Admin/HTTT manages label template preview,
 * primary expiry dates, post-open hours, and semi-finished prep standards.
 */
function ShelfLifeManagementPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();
  const isAdmin = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.USER_WRITE,
  );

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
      sectionTitle="Kiểm soát Date"
      requiredBit={PERMISSIONS.INVENTORY_MAN}
    >
      <PageContainer>
        <InventoryShelfLifeSection
          isAdmin={isAdmin}
          branchIngredients={branchIngredients}
          prepTemplates={state.prepTemplates}
          branchLabels={branchLabels}
          labelTemplateConfig={state.labelTemplateConfig}
          onApproveDisposal={(labelId) => {
            const res = restaurantService.approveLabelDisposal(
              labelId,
              currentUser?.fullName ?? "Quản lý Kho",
            );
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            refreshState();
          }}
          onAdminCancelLabel={(labelId) => {
            const res = restaurantService.cancelShelfLifeLabelByAdmin(
              labelId,
              currentUser?.fullName ?? "Quản lý Kho",
            );
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            refreshState();
          }}
          onUpdatePostOpenHours={(ingId, hrs, primaryExpiryDate) => {
            const res = restaurantService.updateIngredientShelfLifeRule(
              ingId,
              hrs,
              primaryExpiryDate,
            );
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            toast.success(res.message);
            refreshState();
          }}
          onUpsertPrepTemplate={(payload) => {
            const res = restaurantService.upsertPrepTemplate(payload);
            if (!res.ok) {
              toast.error(res.message);
              return;
            }
            toast.success(res.message);
            refreshState();
          }}
          onSaveLabelTemplateConfig={(config) => {
            const res = restaurantService.updateLabelTemplateConfig(config);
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
