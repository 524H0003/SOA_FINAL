import { useState } from "react";

import { KitchenRecipeCardGrid } from "./KitchenRecipeCardGrid";
import { KitchenRecipeEditor } from "./KitchenRecipeEditor";
import { Button } from "@/components/ui/button";
import { InlineRow, Stack } from "@/components/layout/LayoutPrimitives";
import type {
  BomItem,
  Ingredient,
  ItemModifier,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";

/** Payload for creating or updating a dish recipe. */
export interface UpsertDishRecipePayload {
  /** Optional unique identifier for existing dish. */
  readonly id?: string;
  /** Dish display name. */
  readonly name: string;
  /** Dish category name. */
  readonly category: string;
  /** Kitchen station where dish is prepared. */
  readonly station: KitchenStation;
  /** Optional dish price. */
  readonly price?: number;
  /** Dish description. */
  readonly description: string;
  /** Optional image URL. */
  readonly imageUrl?: string;
  /** Bill of materials items. */
  readonly bom: readonly BomItem[];
  /** Recipe preparation steps. */
  readonly recipeSteps: readonly string[];
  /** Optional portion modifiers. */
  readonly modifiers?: readonly ItemModifier[];
}

/** Props for Unified Recipe (SOP) & BOM Lookup / Full-screen Governance view. */
export interface KitchenRecipeSectionProps {
  /** Whether user has admin permissions for edit actions. */
  readonly isAdmin?: boolean;
  /** List of menu items (dishes) to display. */
  readonly menuItems: readonly MenuItem[];
  /** Available ingredient pool for BOM editing. */
  readonly ingredientPool?: readonly Ingredient[];
  /** Callback to create or update a dish recipe. */
  readonly onUpsertDishRecipe?: (
    payload: UpsertDishRecipePayload,
  ) => boolean | Promise<boolean>;
}

const RECIPES_PER_PAGE = 4;

/**
 * Returns concise Vietnamese station label for recipe cards.
 *
 * @param station - KitchenStation enum value
 * @returns Vietnamese station label
 */
function getStationText(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng";
    case "COLD_PREP":
      return "Bếp Lạnh";
    case "BAR":
      return "Quầy Bar";
  }
}

/**
 * Returns standardized step-by-step preparation & plating SOP by station.
 *
 * @param dish - Menu item to get SOP for
 * @returns Array of SOP step strings
 */
function getStationSopSteps(dish: MenuItem): readonly string[] {
  switch (dish.station) {
    case "HOT_POT":
      return [
        "Cân đúng định lượng cốt lẩu & gia vị theo bảng BOM.",
        "Hòa với nước dùng tiêu chuẩn, đun sôi đều trước khi ra pass.",
        "Trang trí bề mặt theo đúng ảnh thành phẩm mẫu.",
      ];
    case "COLD_PREP":
      return [
        "Kiểm tra tem Date NVL/BTP trước khi lấy lên thớt.",
        "Cân đủ trọng lượng tiêu chuẩn (hoặc nhân hệ số phần).",
        "Xếp khay/đĩa và trang trí đúng bố cục ảnh mẫu.",
      ];
    case "BAR":
      return [
        "Đong cốt trà/siro theo đúng định lượng chuẩn.",
        "Thêm đá định mức, lắc đều và đổ ra ly tiêu chuẩn.",
        "Gắn topping & trang trí giống ảnh mẫu trước khi giao.",
      ];
  }
}

/**
 * Resolves effective SOP steps for display without leading number prefixes.
 *
 * @param dish - Menu item to resolve steps for
 * @returns Array of SOP step strings without numbering
 */
function resolveEffectiveSopSteps(dish: MenuItem): readonly string[] {
  const raw =
    dish.recipeSteps && dish.recipeSteps.length > 0
      ? dish.recipeSteps
      : getStationSopSteps(dish);
  return raw.map((step) => step.replace(/^\d+\.\s*/, ""));
}

/**
 * Unified Recipe (SOP) & BOM Lookup / Full-screen Governance view.
 *
 * @param props - Component props
 * @returns JSX element for the recipe section
 */
function KitchenRecipeSection({
  isAdmin = false,
  menuItems,
  ingredientPool = [],
  onUpsertDishRecipe,
}: KitchenRecipeSectionProps): React.JSX.Element {
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [submittedQuery, setSubmittedQuery] = useState<string>("");
  const [stationFilter, setStationFilter] = useState<"ALL" | KitchenStation>(
    "ALL",
  );
  const [page, setPage] = useState<number>(1);
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingDish, setEditingDish] = useState<MenuItem | undefined>();

  const cleanQuery = submittedQuery.trim().toLowerCase();
  const filteredDishes = menuItems.filter((item) => {
    const matchStation =
      stationFilter === "ALL" || item.station === stationFilter;
    const matchQuery =
      cleanQuery.length === 0 || item.name.toLowerCase().includes(cleanQuery);
    return matchStation && matchQuery;
  });

  const totalItems = filteredDishes.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RECIPES_PER_PAGE));
  const safePage = Math.min(page, totalPages);

  const canEdit = isAdmin && onUpsertDishRecipe !== undefined;

  /** Submits typed keyword to filter recipes. */
  function handleSubmitSearch(): void {
    setSubmittedQuery(draftQuery);
    setPage(1);
  }

  /** Clears both draft and submitted search keywords. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
    setPage(1);
  }

  function closeEditor(): void {
    setEditorOpen(false);
    setEditingDish(undefined);
  }

  if (editorOpen && onUpsertDishRecipe) {
    return (
      <KitchenRecipeEditor
        isEditing={editingDish !== undefined}
        editingDish={editingDish}
        ingredientPool={ingredientPool}
        onUpsertDishRecipe={onUpsertDishRecipe}
        onClose={closeEditor}
      />
    );
  }

  return (
    <Stack gap="lg">
      <InlineRow justify="end">
        {canEdit ? (
          <Button
            onClick={() => {
              setEditingDish(undefined);
              setEditorOpen(true);
            }}
          >
            Tạo công thức mới
          </Button>
        ) : null}
      </InlineRow>

      <KitchenRecipeCardGrid
        dishes={filteredDishes}
        stationFilter={stationFilter}
        onStationFilterChange={setStationFilter}
        onClearSearch={handleClearSearch}
        onSubmitSearch={handleSubmitSearch}
        ingredientPool={ingredientPool}
        resolveEffectiveSopSteps={resolveEffectiveSopSteps}
        getStationText={getStationText}
        isAdmin={canEdit}
        onEditDish={(dish) => {
          setEditingDish(dish);
          setEditorOpen(true);
        }}
        setPage={setPage}
        totalPages={totalPages}
        safePage={safePage}
      />
    </Stack>
  );
}

export default KitchenRecipeSection;
