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

/** Builds nested Map supplierId -> ingredientId -> mapped supplierSku. */
export function buildSupplierSkuLookup(
  supplierSkus: readonly {
    readonly supplierId: string;
    readonly ingredientId: string;
    readonly supplierSku: string;
  }[],
): ReadonlyMap<string, ReadonlyMap<string, string>> {
  const outer = new Map<string, Map<string, string>>();
  for (const row of supplierSkus) {
    let inner = outer.get(row.supplierId);
    if (!inner) {
      inner = new Map<string, string>();
      outer.set(row.supplierId, inner);
    }
    if (!inner.has(row.ingredientId)) {
      inner.set(row.ingredientId, row.supplierSku);
    }
  }
  return outer;
}

/** Finds pre-saved supplier SKU for a (supplierId, ingredientId) pair. */
export function findSavedSupplierSku(
  supplierSkus: readonly {
    readonly supplierId: string;
    readonly ingredientId: string;
    readonly supplierSku: string;
  }[],
  supplierId: string,
  ingredientId: string,
): string {
  if (!supplierId || !ingredientId) {
    return "";
  }
  const match = supplierSkus.find(
    (row) =>
      row.supplierId === supplierId && row.ingredientId === ingredientId,
  );
  return match?.supplierSku ?? "";
}

/** Groups supplier SKU labels per ingredientId for table/stocktake badges. */
export function groupSupplierSkusByIngredient(
  supplierSkus: readonly {
    readonly supplierId: string;
    readonly ingredientId: string;
    readonly supplierSku: string;
  }[],
  suppliers: readonly { readonly id: string; readonly name: string }[],
): ReadonlyMap<
  string,
  readonly {
    readonly supplierId: string;
    readonly supplierName: string;
    readonly supplierSku: string;
  }[]
> {
  const supNameById = new Map(suppliers.map((s) => [s.id, s.name]));
  const result = new Map<
    string,
    {
      readonly supplierId: string;
      readonly supplierName: string;
      readonly supplierSku: string;
    }[]
  >();
  for (const mapping of supplierSkus) {
    const list = result.get(mapping.ingredientId) ?? [];
    list.push({
      supplierId: mapping.supplierId,
      supplierName: supNameById.get(mapping.supplierId) ?? mapping.supplierId,
      supplierSku: mapping.supplierSku,
    });
    result.set(mapping.ingredientId, list);
  }
  return result;
}

/** Computes real-time total VND shrinkage and affected item count. */
export function computeLiveShrinkageSummary(
  stocktakeGroups: readonly StocktakeGroup[],
  countedInputs: ReadonlyMap<string, string>,
): { readonly liveShrinkageVnd: number; readonly liveLossCount: number } {
  let liveShrinkageVnd = 0;
  let liveLossCount = 0;
  for (const group of stocktakeGroups) {
    for (const ing of group.items) {
      const expected = Math.max(
        0,
        Number((ing.physical - ing.consumedToday).toFixed(3)),
      );
      const rawInput = (countedInputs.get(ing.id) ?? "").trim();
      const parsedCount = Number(rawInput);
      const hasInput =
        rawInput.length > 0 && !Number.isNaN(parsedCount) && parsedCount >= 0;
      if (!hasInput) {
        continue;
      }
      const lossQty = parsedCount < expected ? expected - parsedCount : 0;
      if (lossQty > 0) {
        const unitCost = ing.unitCost ?? ing.standardUnitCost ?? 0;
        liveShrinkageVnd += Math.round(lossQty * unitCost);
        liveLossCount += 1;
      }
    }
  }
  return { liveShrinkageVnd, liveLossCount };
}

/** Validates PO form header & draft lines and builds parsed PO line items. */
export function validateAndBuildPoDraft(
  poSupplierId: string,
  poOrderDate: string,
  poExpectedDate: string,
  poDraftLines: readonly PoDraftLine[],
): {
  readonly errors: Map<string, string>;
  readonly parsedLines: {
    readonly ingredientId: string;
    readonly supplierSku: string;
    readonly orderedQty: number;
    readonly unitCost: number;
  }[];
} {
  const errors = new Map<string, string>();
  if (!poSupplierId) {
    errors.set("supplierId", "Vui lòng chọn nhà cung cấp đã ký kết.");
  }
  if (!poOrderDate) {
    errors.set("orderDate", "Vui lòng chọn ngày đặt hàng.");
  }
  if (!poExpectedDate) {
    errors.set("expectedDate", "Vui lòng chọn ngày giao dự kiến.");
  } else if (poOrderDate && poExpectedDate < poOrderDate) {
    errors.set(
      "expectedDate",
      "Ngày giao dự kiến phải từ ngày đặt hàng trở đi.",
    );
  }
  const parsedLines: {
    readonly ingredientId: string;
    readonly supplierSku: string;
    readonly orderedQty: number;
    readonly unitCost: number;
  }[] = [];
  for (const row of poDraftLines) {
    if (!row.ingredientId) {
      errors.set(`${row.rowKey}:ingredientId`, "Chọn nguyên liệu.");
    }
    if (row.supplierSku.trim().length === 0) {
      errors.set(
        `${row.rowKey}:supplierSku`,
        "Nguyên liệu chưa được Quản trị hệ thống ánh xạ mã SKU cho NCC này",
      );
    }
    const qtyNum = Number(row.orderedQty);
    const costNum = Number(row.unitCost);
    if (
      row.orderedQty.trim().length === 0 ||
      Number.isNaN(qtyNum) ||
      qtyNum <= 0
    ) {
      errors.set(`${row.rowKey}:orderedQty`, "Nhập SL > 0.");
    }
    if (
      row.unitCost.trim().length === 0 ||
      Number.isNaN(costNum) ||
      costNum < 0
    ) {
      errors.set(`${row.rowKey}:unitCost`, "Nhập đơn giá >= 0.");
    }
    if (
      row.ingredientId &&
      row.supplierSku.trim().length > 0 &&
      !Number.isNaN(qtyNum) &&
      qtyNum > 0 &&
      !Number.isNaN(costNum) &&
      costNum >= 0
    ) {
      parsedLines.push({
        ingredientId: row.ingredientId,
        supplierSku: row.supplierSku.trim(),
        orderedQty: qtyNum,
        unitCost: costNum,
      });
    }
  }
  return { errors, parsedLines };
}

/** Local form state representing one requested ingredient row in PO modal. */
export interface PoDraftLine {
  /** Unique React list key for dynamic row editing. */
  readonly rowKey: string;
  /** Selected ingredient id from active branch catalog. */
  readonly ingredientId: string;
  /** External supplier SKU code entered or auto-filled for this pair. */
  readonly supplierSku: string;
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
