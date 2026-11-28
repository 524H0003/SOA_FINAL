import type {
  Ingredient,
  PurchaseOrder,
} from "@/src/types/restaurant";
import { getTodayYmd, type PoDraftLine } from "./inventoryHelpers";

/** Validates new ingredient form fields before calling InventoryService. */
export function validateNewIngredientForm(fields: {
  readonly name: string;
  readonly category: string;
  readonly resolvedWarehouseId: string;
  readonly unit: string;
  readonly shelfLifeHours: string;
  readonly qty: string;
  readonly min: string;
  readonly primaryExpiry: string;
}): {
  readonly errors: Map<string, string>;
  readonly qtyNum: number;
  readonly minNum: number;
  readonly shelfLifeNum: number;
} {
  const qtyNum = Number(fields.qty);
  const minNum = Number(fields.min);
  const shelfLifeNum = Number(fields.shelfLifeHours);
  const todayYmd = getTodayYmd();
  const errors = new Map<string, string>();

  if (fields.name.trim().length === 0) {
    errors.set("name", "Vui lòng nhập tên nguyên liệu.");
  }
  if (fields.category.trim().length === 0) {
    errors.set("category", "Vui lòng chọn nhóm nguyên liệu.");
  }
  if (!fields.resolvedWarehouseId) {
    errors.set("name", "Chi nhánh hiện tại chưa có kho lưu trữ.");
  }
  if (fields.unit.trim().length === 0) {
    errors.set("unit", "Vui lòng chọn đơn vị tính chuẩn.");
  }
  if (
    fields.shelfLifeHours.trim().length === 0 ||
    Number.isNaN(shelfLifeNum) ||
    shelfLifeNum <= 0
  ) {
    errors.set("shelfLife", "Vui lòng nhập số giờ hợp lệ (> 0).");
  }
  if (fields.qty.trim().length === 0 || Number.isNaN(qtyNum) || qtyNum < 0) {
    errors.set("qty", "Vui lòng nhập tồn đầu hợp lệ (>= 0).");
  }
  if (fields.min.trim().length === 0 || Number.isNaN(minNum) || minNum < 0) {
    errors.set("min", "Vui lòng nhập ngưỡng cảnh báo (>= 0).");
  }
  if (
    !Number.isNaN(qtyNum) &&
    qtyNum > 0 &&
    fields.primaryExpiry.trim().length === 0
  ) {
    errors.set("expiry", "Vui lòng chọn HSD gốc khi có tồn đầu.");
  } else if (
    fields.primaryExpiry.trim().length > 0 &&
    fields.primaryExpiry < todayYmd
  ) {
    errors.set("expiry", "HSD gốc không được nhỏ hơn ngày hôm nay.");
  }
  return { errors, qtyNum, minNum, shelfLifeNum };
}

/** Computes total expected VND cost across draft PO rows. */
export function computeDraftPoTotal(lines: readonly PoDraftLine[]): number {
  return lines.reduce((sum, row) => {
    const qty = Number(row.orderedQty);
    const cost = Number(row.unitCost);
    if (Number.isNaN(qty) || Number.isNaN(cost) || qty <= 0 || cost < 0) {
      return sum;
    }
    return sum + qty * cost;
  }, 0);
}

/** Computes total VND value of hand-counted PO receipt inputs. */
export function computeReceiptActualTotal(
  po: PurchaseOrder | null,
  receiptInputs: ReadonlyMap<string, string>,
): number {
  if (!po) {
    return 0;
  }
  return po.lines.reduce((sum, line) => {
    const rawVal = (receiptInputs.get(line.ingredientId) ?? "").trim();
    const counted = Number(rawVal);
    if (rawVal.length === 0 || Number.isNaN(counted) || counted < 0) {
      return sum;
    }
    return sum + counted * line.unitCost;
  }, 0);
}

/** Aggregates pending PO ordered quantities by ingredient id. */
export function buildPendingQtyMap(
  purchaseOrders: readonly PurchaseOrder[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const po of purchaseOrders) {
    if (po.status !== "PENDING") {
      continue;
    }
    for (const line of po.lines) {
      const prev = map.get(line.ingredientId) ?? 0;
      map.set(line.ingredientId, Number((prev + line.orderedQty).toFixed(3)));
    }
  }
  return map;
}

/** Filters branch ingredients matching search query. */
export function filterBranchIngredients(
  items: readonly Ingredient[],
  query: string,
): readonly Ingredient[] {
  const q = query.trim().toLowerCase();
  return items.filter(
    (i) => q.length === 0 || i.name.toLowerCase().includes(q),
  );
}
