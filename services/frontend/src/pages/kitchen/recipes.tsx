import {
  KitchenRecipeSection,
  type UpsertDishRecipePayload,
} from "@/src/components/kitchen/KitchenRecipeSection";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { PageContainer } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import { type Ingredient, PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

/**
 * Unified Dish Recipe (SOP) & BOM governance page:
 *
 * - Kitchen / Managers browse plating photos, BOM weights & SOP steps
 * - Admin/HTTT creates dishes and edits BOM quantities & preparation steps
 */
function KitchenRecipesPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();
  const isAdmin = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.RECIPE_MANAGE,
  );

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

  /** Persists dish info, BOM ingredients, and SOP preparation steps together. */
  async function handleUpsertDishRecipe(
    payload: UpsertDishRecipePayload,
  ): Promise<boolean> {
    const existing = payload.id
      ? state.menuItems.find((m) => m.id === payload.id)
      : undefined;
    if (!existing) {
      toast.error(
        "Vui lòng tạo món mới tại trang Thực đơn món ăn trước khi gắn định mức BOM.",
      );
      return false;
    }
    const itemRes = await restaurantService.upsertMenuItem({
      id: existing.id,
      name: payload.name,
      category: payload.category,
      station: payload.station,
      price: existing.price,
      description: payload.description,
      imageUrl: payload.imageUrl,
      badge: existing.badge,
      recipeSteps: payload.recipeSteps,
      modifiers: payload.modifiers,
    });
    if (!itemRes.ok || !itemRes.data) {
      toast.error(itemRes.message);
      return false;
    }
    const bomRes = await restaurantService.updateMenuBom(
      itemRes.data.id,
      payload.bom,
      payload.recipeSteps,
      payload.modifiers,
    );
    if (!bomRes.ok) {
      toast.error(bomRes.message);
      return false;
    }
    toast.success(
      payload.id
        ? "Đã cập nhật công thức & định mức BOM."
        : "Đã tạo công thức món & định mức BOM mới.",
    );
    refreshState();
    return true;
  }

  return (
    <BackofficeLayout
      sectionTitle="Công thức & BOM"
      anyOfMask={PERMISSIONS.RECIPE_MANAGE | PERMISSIONS.ORDER_PROCESS}
    >
      <PageContainer>
        <KitchenRecipeSection
          isAdmin={isAdmin}
          menuItems={state.menuItems}
          ingredientPool={ingredientPool}
          onUpsertDishRecipe={handleUpsertDishRecipe}
        />
      </PageContainer>
    </BackofficeLayout>
  );
}

export default KitchenRecipesPage;
