import type {
  Ingredient,
  MenuItem,
  OrderRecord,
  PurchaseOrder,
} from "@/src/types/restaurant";

/** Daily sales & cost metrics for a single dish on a single calendar day. */
export interface DailyDishCell {
  /** Calendar date in `YYYY-MM-DD`. */
  readonly ymd: string;
  /** Short display label e.g. `25/11`. */
  readonly shortDate: string;
  /** Quantity sold on that day. */
  readonly qty: number;
  /** Revenue in VND (`qty * price`). */
  readonly revenue: number;
  /** Cost of goods sold in VND, or null when source costs are missing. */
  readonly cost: number | null;
  /** Cost percentage, or null when source costs are missing. */
  readonly costPct: number | null;
}

/** Aggregated row in the COGS & usage matrix for a single dish. */
export interface DishMatrixRow {
  /** Menu item id. */
  readonly id: string;
  /** Dish display name. */
  readonly name: string;
  /** Dish category. */
  readonly category: string;
  /** Ingredient measurement unit from the BOM. */
  readonly unitLabel: string;
  /** Menu selling price in VND. */
  readonly price: number;
  /** Configured standard cost per serving in VND, or null when unavailable. */
  readonly unitCost: number | null;
  /** Total quantity sold in the selected range. */
  readonly totalQty: number;
  /** Total revenue in VND in the selected range. */
  readonly totalRevenue: number;
  /** Total COGS in VND in the selected range. */
  readonly totalCost: number | null;
  /** Average COGS percentage for the dish in the selected range. */
  readonly totalCostPct: number | null;
  /** Per-day cells ordered from `fromDate` to `toDate`. */
  readonly days: readonly DailyDishCell[];
}

/** Column total for a single calendar day across all visible dishes. */
export interface DailyColumnTotal {
  /** Calendar date in `YYYY-MM-DD`. */
  readonly ymd: string;
  /** Short display label e.g. `25/11`. */
  readonly shortDate: string;
  /** Total quantity sold across visible dishes. */
  readonly qty: number;
  /** Total revenue across visible dishes. */
  readonly revenue: number;
  /** Total cost across visible dishes. */
  readonly cost: number | null;
  /** Weighted COGS percentage (`cost / revenue * 100`), or null when unavailable. */
  readonly costPct: number | null;
}

/** Complete computed date-range matrix dataset. */
export interface MonthlyCogsMatrix {
  /** Range start in `YYYY-MM-DD`. */
  readonly fromDate: string;
  /** Range end in `YYYY-MM-DD`. */
  readonly toDate: string;
  /** Number of calendar days included. */
  readonly dayCount: number;
  /** Per-dish rows. */
  readonly rows: readonly DishMatrixRow[];
  /** Per-day totals aligned with the date range. */
  readonly dailyTotals: readonly DailyColumnTotal[];
  /** Grand total quantity. */
  readonly grandQty: number;
  /** Grand total revenue in VND. */
  readonly grandRevenue: number;
  /** Grand total COGS in VND. */
  readonly grandCost: number | null;
  /** Grand weighted COGS percentage, or null when cost data is unavailable. */
  readonly grandCostPct: number | null;
}

/** Parameters for building the date-range COGS matrix. */
export interface BuildMonthlyCogsMatrixParams {
  /** Start date in `YYYY-MM-DD`. */
  readonly fromDate: string;
  /** End date in `YYYY-MM-DD`. */
  readonly toDate: string;
  /** Active branch identifier. */
  readonly activeBranchId: string;
  /** Menu items to include in the matrix. */
  readonly menuItems: readonly MenuItem[];
  /** Branch/chain ingredients carrying HTTT standardUnitCost. */
  readonly ingredients: readonly Ingredient[];
  /** Purchase orders used to resolve ingredient unit costs. */
  readonly purchaseOrders: readonly PurchaseOrder[];
  /** Orders used to aggregate live sales quantities. */
  readonly orders: readonly OrderRecord[];
}

/** Resolves available ingredient costs from HTTT and purchase orders. */
export function buildEffectiveIngredientCostMap(
  ingredients: readonly Ingredient[],
  purchaseOrders: readonly PurchaseOrder[],
): Map<string, number> {
  const costMap = new Map<string, number>();
  for (const po of purchaseOrders) {
    if (po.status === "CANCELLED") continue;
    for (const line of po.lines) {
      if (line.unitCost > 0) {
        costMap.set(line.ingredientId, line.unitCost);
      }
    }
  }
  for (const ing of ingredients) {
    if (ing.standardUnitCost !== undefined && ing.standardUnitCost > 0) {
      costMap.set(ing.id, ing.standardUnitCost);
    }
  }
  return costMap;
}

/** Computes standard COGS only when all BOM ingredient costs are configured. */
function computeDishUnitCost(
  item: MenuItem,
  costMap: ReadonlyMap<string, number>,
): number | null {
  if (item.bom.length === 0) {
    return null;
  }
  let total = 0;
  for (const line of item.bom) {
    const unitCost = costMap.get(line.ingredientId);
    if (unitCost === undefined) {
      return null;
    }
    total += line.baseQuantity * unitCost;
  }
  return Math.round(total);
}

/** Uses the first BOM measurement unit without guessing missing values. */
function resolveDishUnit(item: MenuItem): string {
  const firstUnit = item.bom[0]?.unit?.trim().toUpperCase();
  return firstUnit || "—";
}

/** Formats Date into local `YYYY-MM-DD`. */
export function toLocalYmd(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** Builds COGS & Usage matrix across `fromDate..toDate` (max 31 days). */
export function buildMonthlyCogsMatrix(
  params: BuildMonthlyCogsMatrixParams,
): MonthlyCogsMatrix {
  const {
    fromDate,
    toDate,
    activeBranchId,
    menuItems,
    ingredients,
    purchaseOrders,
    orders,
  } = params;

  const startDate = new Date(`${fromDate}T00:00:00`);
  const endDate = new Date(`${toDate}T00:00:00`);
  const dateList: Date[] = [];

  if (
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime()) &&
    startDate <= endDate
  ) {
    const cursor = new Date(startDate);
    while (cursor <= endDate && dateList.length < 31) {
      dateList.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const costMap = buildEffectiveIngredientCostMap(ingredients, purchaseOrders);

  const liveOrderQtyByDishDay = new Map<string, number>();
  for (const order of orders) {
    if (
      order.branchId !== activeBranchId ||
      order.status === "CANCELLED" ||
      order.paymentStatus === "UNPAID"
    ) {
      continue;
    }
    const ymd = order.createdAt.slice(0, 10);
    for (const line of order.lines) {
      const key = `${line.menuItemId}::${ymd}`;
      liveOrderQtyByDishDay.set(
        key,
        (liveOrderQtyByDishDay.get(key) ?? 0) + line.quantity,
      );
    }
  }

  const dailyQtyAcc = new Map<string, number>();
  const dailyRevAcc = new Map<string, number>();
  const dailyCostAcc = new Map<string, number>();
  const dailyUnknownCost = new Set<string>();

  const rows: DishMatrixRow[] = menuItems.map((item) => {
    const unitCost = computeDishUnitCost(item, costMap);
    const days: DailyDishCell[] = [];
    let totalQty = 0;
    let totalRevenue = 0;
    let totalCost: number | null = 0;

    for (const d of dateList) {
      const ymd = toLocalYmd(d);
      const shortDate = `${String(d.getDate()).padStart(2, "0")}/${String(
        d.getMonth() + 1,
      ).padStart(2, "0")}`;
      const liveQty = liveOrderQtyByDishDay.get(`${item.id}::${ymd}`) ?? 0;
      const qty = liveQty;
      const revenue = qty * item.price;
      const cost = unitCost === null && qty > 0 ? null : qty * (unitCost ?? 0);
      const costPct =
        revenue > 0 ? (cost === null ? null : (cost / revenue) * 100) : 0;

      days.push({ ymd, shortDate, qty, revenue, cost, costPct });
      totalQty += qty;
      totalRevenue += revenue;
      if (cost === null) {
        totalCost = null;
        dailyUnknownCost.add(ymd);
      } else {
        if (totalCost !== null) totalCost += cost;
        dailyCostAcc.set(ymd, (dailyCostAcc.get(ymd) ?? 0) + cost);
      }

      dailyQtyAcc.set(ymd, (dailyQtyAcc.get(ymd) ?? 0) + qty);
      dailyRevAcc.set(ymd, (dailyRevAcc.get(ymd) ?? 0) + revenue);
    }

    const totalCostPct =
      totalRevenue > 0
        ? totalCost === null
          ? null
          : (totalCost / totalRevenue) * 100
        : 0;

    return {
      id: item.id,
      name: item.name,
      category: item.category,
      unitLabel: resolveDishUnit(item),
      price: item.price,
      unitCost,
      totalQty,
      totalRevenue,
      totalCost,
      totalCostPct,
      days,
    };
  });

  const dailyTotals: DailyColumnTotal[] = dateList.map((d) => {
    const ymd = toLocalYmd(d);
    const shortDate = `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1,
    ).padStart(2, "0")}`;
    const qty = dailyQtyAcc.get(ymd) ?? 0;
    const revenue = dailyRevAcc.get(ymd) ?? 0;
    const cost = dailyUnknownCost.has(ymd)
      ? null
      : (dailyCostAcc.get(ymd) ?? 0);
    return {
      ymd,
      shortDate,
      qty,
      revenue,
      cost,
      costPct:
        revenue > 0
          ? cost === null
            ? null
            : (cost / revenue) * 100
          : 0,
    };
  });

  const grandQty = rows.reduce((s, r) => s + r.totalQty, 0);
  const grandRevenue = rows.reduce((s, r) => s + r.totalRevenue, 0);
  const grandCost = rows.some((row) => row.totalCost === null)
    ? null
    : rows.reduce((sum, row) => sum + (row.totalCost ?? 0), 0);
  const grandCostPct =
    grandRevenue > 0
      ? grandCost === null
        ? null
        : (grandCost / grandRevenue) * 100
      : 0;

  return {
    fromDate,
    toDate,
    dayCount: dateList.length,
    rows,
    dailyTotals,
    grandQty,
    grandRevenue,
    grandCost,
    grandCostPct,
  };
}

/** Downloads the COGS matrix as UTF-8 BOM CSV for Excel. */
export function downloadMatrixCsv(matrix: MonthlyCogsMatrix): void {
  const dayHeaders = matrix.dailyTotals
    .flatMap((d) => [
      `${d.shortDate} - Xuất`,
      `${d.shortDate} - Cost`,
      `${d.shortDate} - % Cost`,
    ]);

  const header = [
    "Món ăn",
    "Nhóm món",
    "ĐVT",
    "Giá bán",
    "Tổng xuất",
    "Tổng Cost",
    "% Cost",
    ...dayHeaders,
  ];

  const lines = matrix.rows.map((r) => [
    `"${r.name.replace(/"/g, '""')}"`,
    `"${r.category.replace(/"/g, '""')}"`,
    r.unitLabel,
    String(r.price),
    String(r.totalQty),
    r.totalCost === null ? "" : String(r.totalCost),
    r.totalCostPct === null ? "" : r.totalCostPct.toFixed(1),
    ...r.days.flatMap((c) => [
      String(c.qty),
      c.cost === null ? "" : String(c.cost),
      c.costPct === null ? "" : c.costPct.toFixed(1),
    ]),
  ]);

  const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bao-cao-cost-${matrix.fromDate}-den-${matrix.toDate}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
