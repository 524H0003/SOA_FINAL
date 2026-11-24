import type { Ingredient } from "@/src/types/restaurant";

export const STANDARD_UNITS: readonly string[] = ["KG", "PAK"];

export const INGREDIENT_CATEGORIES: readonly string[] = [
  "Thịt & Viên thả lẩu",
  "Hải sản tươi sống",
  "Rau & Nấm",
  "Cốt lẩu & Gia vị",
  "Đồ khô & Đồ uống",
];

/** Grouped stocktake section holding category title and its ingredients. */
export interface StocktakeGroup {
  /** Food group display heading e.g. Thịt & Viên thả lẩu. */
  readonly name: string;
  /** Ingredients belonging to this operational category. */
  readonly items: readonly Ingredient[];
}

/** Groups branch ingredients into clean food sections for stocktake audits. */
export function groupIngredientsByCategory(
  items: readonly Ingredient[],
): readonly StocktakeGroup[] {
  const byCat = new Map<string, Ingredient[]>();
  for (const ing of items) {
    const cat = ing.category?.trim() || "Khác";
    const list = byCat.get(cat) ?? [];
    list.push(ing);
    byCat.set(cat, list);
  }

  const ordered: StocktakeGroup[] = [];
  const visited = new Set<string>();
  for (const stdCat of INGREDIENT_CATEGORIES) {
    const groupItems = byCat.get(stdCat);
    if (groupItems && groupItems.length > 0) {
      ordered.push({ name: stdCat, items: groupItems });
      visited.add(stdCat);
    }
  }
  for (const [cat, groupItems] of byCat.entries()) {
    if (!visited.has(cat) && groupItems.length > 0) {
      ordered.push({ name: cat, items: groupItems });
    }
  }
  return ordered;
}

/** Local form state representing one requested ingredient row in PO modal. */
export interface PoDraftLine {
  /** Unique React list key for dynamic row editing. */
  readonly rowKey: string;
  /** Selected ingredient id from active branch catalog. */
  readonly ingredientId: string;
  /** Raw typed quantity string (starts empty, manager fills explicitly). */
  readonly orderedQty: string;
  /** Raw typed VND unit cost string (starts empty). */
  readonly unitCost: string;
}

/** Formats ISO date-time string into DD/MM/YYYY HH:mm Vietnamese format. */
export function formatDateTimeVn(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "--";
  }
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Formats YYYY-MM-DD date string into DD/MM/YYYY display format. */
export function formatDateVn(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) {
    return ymd;
  }
  const year = parts.at(0) ?? "";
  const month = parts.at(1) ?? "";
  const day = parts.at(2) ?? "";
  return `${day}/${month}/${year}`;
}

/** Computes today's local YYYY-MM-DD date string for date input defaults. */
export function getTodayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}
