import { BomCatalogView } from "@/src/components/bom/BomCatalogView";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { type Ingredient, PERMISSIONS } from "@/src/types/restaurant";

/**
 * Standardized Dish Recipe (BOM) governance page restricted to Manager & Admin.
 */
function BomPage(): React.JSX.Element {
  const { state, refreshState } = useRestaurant();

  const branchWarehouseIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === state.activeBranchId)
      .map((w) => w.id),
  );
  const branchIngredients = state.ingredients.filter((i) =>
    branchWarehouseIds.has(i.warehouseId),
  );
  const ingredientPool: readonly Ingredient[] =
    branchIngredients.length > 0 ? branchIngredients : state.ingredients;

  return (
    <BackofficeLayout
      sectionTitle="Định mức BOM"
      requiredBit={PERMISSIONS.INVENTORY_MAN}
    >
      <PageContainer>
        <BomCatalogView
          menuItems={state.menuItems}
          ingredientPool={ingredientPool}
          onUpdateMenuBom={(menuId, bom) => {
            restaurantService.updateMenuBom(menuId, bom);
            refreshState();
          }}
        />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default BomPage;
