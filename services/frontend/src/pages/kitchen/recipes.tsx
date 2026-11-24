import { KitchenRecipeSection } from "@/src/components/kitchen/KitchenRecipeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";

/**
 * Kitchen standardized BOM recipe & portion chart lookup page synchronized
 * from company HTTT/R&D menu BOM configuration.
 */
function KitchenRecipesPage(): React.JSX.Element {
  const { state } = useRestaurant();

  return (
    <BackofficeLayout
      sectionTitle="Công thức món (BOM)"
      anyOfMask={PERMISSIONS.ORDER_PROCESS | PERMISSIONS.INVENTORY_MAN}
    >
      <PageContainer>
        <KitchenRecipeSection menuItems={state.menuItems} />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default KitchenRecipesPage;
