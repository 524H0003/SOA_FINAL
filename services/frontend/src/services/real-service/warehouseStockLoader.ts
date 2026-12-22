/** Helper hydrating per-warehouse stock rows across MAIN and ZONE warehouses. */

import type { ApiIngredient, ApiWarehouse } from "../api/inventory";
import { inventoryApi } from "../api";
import type { WarehouseStockItem } from "@/src/types/restaurant";
import { toNum } from "./utils";

/**
 * Fetches `/api/v1/stock` per warehouse so MAIN, Kitchen, and Bar inventories
 * stay isolated without overwriting each other.
 */
export async function loadWarehouseStocks(
  warehouses: readonly ApiWarehouse[],
  ingredients: readonly ApiIngredient[],
  canReadStock: boolean,
): Promise<readonly WarehouseStockItem[]> {
  if (!canReadStock || warehouses.length === 0) {
    return [];
  }
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const settled = await Promise.allSettled(
    warehouses.map((wh) =>
      inventoryApi.listStock({
        branch_id: wh.branch_id,
        warehouse_id: wh.id,
      }),
    ),
  );
  const rows: WarehouseStockItem[] = [];
  for (const res of settled) {
    if (res.status !== "fulfilled" || !res.value.ok) {
      continue;
    }
    for (const s of res.value.data) {
      const ing = ingMap.get(s.ingredient_id);
      const physical = toNum(s.physical ?? s.physical_qty);
      const reserved = toNum(s.reserved ?? s.reserved_qty);
      const available =
        s.available !== undefined || s.available_qty !== undefined
          ? toNum(s.available ?? s.available_qty)
          : Math.max(0, physical - reserved);
      rows.push({
        warehouseId: s.warehouse_id,
        ingredientId: s.ingredient_id,
        sku: ing?.sku ?? undefined,
        ingredientName: ing?.name ?? s.ingredient_id,
        unit: ing?.unit ?? "",
        quantityOnHand: physical,
        reservedQuantity: reserved,
        availableQuantity: available,
        minThreshold: toNum(ing?.min_stock_level),
      });
    }
  }
  return rows;
}
