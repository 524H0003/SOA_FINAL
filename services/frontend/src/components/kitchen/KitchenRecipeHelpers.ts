import type {
  BomItem,
  Ingredient,
  ItemModifier,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";

/** Payload saved from the full-screen Recipe & BOM editor. */
export interface UpsertDishRecipePayload {
  /** Existing dish ID when editing, omitted when creating a new recipe. */
  readonly id?: string;
  /** Dish display name. */
  readonly name: string;
  /** Menu category name. */
  readonly category: string;
  /** Target kitchen preparation station. */
  readonly station: KitchenStation;
  /** Default price when creating a brand new dish. */
  readonly price?: number;
  /** Short dish description shown on card. */
  readonly description: string;
  /** Plating reference image URL. */
  readonly imageUrl?: string;
  /** Ingredient BOM weights per standard portion. */
  readonly bom: readonly BomItem[];
  /** Numberless step-by-step preparation & plating SOP instructions. */
  readonly recipeSteps: readonly string[];
  /** Portion sizes / taste options and BOM scaling factors. */
  readonly modifiers?: readonly ItemModifier[];
}

/** Props for Unified Recipe (SOP) & BOM Lookup / Full-screen Governance view. */
export interface KitchenRecipeSectionProps {
  /** Whether current user belongs to Admin/HTTT role allowed to create/edit. */
  readonly isAdmin?: boolean;
  /** Full menu item catalog including BOM recipes and plating photos. */
  readonly menuItems: readonly MenuItem[];
  /** Branch/global ingredient catalog used when editing BOM lines. */
  readonly ingredientPool?: readonly Ingredient[];
  /** Callback invoked when Admin saves a created or edited dish recipe. */
  readonly onUpsertDishRecipe?: (
    payload: UpsertDishRecipePayload,
  ) => Promise<boolean>;
}

/** Editable draft row inside the full-screen BOM editor. */
export interface DraftBomRow {
  /** Ingredient ID from ingredientPool. */
  readonly ingredientId: string;
  /** Raw string input for numeric quantity validation. */
  readonly quantityText: string;
}

/** Editable draft row inside the Modifiers & Portion Factor editor. */
export interface DraftModifierRow {
  /** Modifier identifier. */
  readonly id: string;
  /** Customer-facing modifier name e.g. Tiêu chuẩn, Phần lớn. */
  readonly name: string;
  /** BOM quantity multiplier text e.g. 1, 1.4. */
  readonly factorText: string;
  /** Extra surcharge in VND text e.g. 0, 45000. */
  readonly priceText: string;
}

export const STANDARD_CATEGORIES: readonly string[] = [
  "Nước lẩu",
  "Thịt nhúng",
  "Hải sản",
  "Viên thả lẩu",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ uống",
];

export const RECIPES_PER_PAGE = 4;

/** Safely converts select value into KitchenStation. */
export function parseStation(val: string | null): KitchenStation {
  if (val === "HOT_POT" || val === "COLD_PREP" || val === "BAR") {
    return val;
  }
  return "HOT_POT";
}

/** Returns concise Vietnamese station label for recipe cards. */
export function getStationText(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng";
    case "COLD_PREP":
      return "Bếp Lạnh";
    case "BAR":
      return "Quầy Bar";
  }
}

/** Returns standardized step-by-step preparation & plating SOP by station. */
export function getStationSopSteps(dish: MenuItem): readonly string[] {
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

/** Resolves effective SOP steps for display without leading number prefixes. */
export function resolveEffectiveSopSteps(dish: MenuItem): readonly string[] {
  const raw =
    dish.recipeSteps && dish.recipeSteps.length > 0
      ? dish.recipeSteps
      : getStationSopSteps(dish);
  return raw.map((step) => step.replace(/^\d+\.\s*/, ""));
}

/**
 * Unified Recipe (SOP) & BOM workstation:
 *
 * - Submit-based full-width search bar + station filter pills + + Tạo công thức
 * - Balanced 2-column recipe cards with dish photo, BOM quantities, & SOP steps
 * - Full-screen Create/Edit view mirroring the outer card structure
 */
