import type {
  Ingredient,
  IngredientPriceLog,
  OperationResult,
  StocktakeRecord,
} from "@/src/types/restaurant";
import type { Warehouse } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import type { AddIngredientPayload, ServiceContext } from "./types";
/** Receives a stock batch into inventory. */
export function receiveStockBatch(
  ctx: ServiceContext,
  ingredientId: string,
  addedQuantity: number,
): OperationResult<null> {
  if (addedQuantity <= 0) {
    return { ok: false, message: "Số lượng nhập lô phải lớn hơn 0." };
  }
  const state = ctx.getState();
  const target = state.ingredients.find((i) => i.id === ingredientId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy nguyên liệu." };
  }
  const nextIngredients = state.ingredients.map((i) =>
    i.id === ingredientId
      ? { ...i, physical: Number((i.physical + addedQuantity).toFixed(3)) }
      : i,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Kho",
    `Nhập thêm ${addedQuantity} ${target.unit} "${target.name}".`,
  );
  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã nhập kho ${addedQuantity} ${target.unit} ${target.name}.`,
  };
}

/** Adds a brand new inventory ingredient. */
export function addIngredient(
  ctx: ServiceContext,
  payload: AddIngredientPayload,
): OperationResult<Ingredient> {
  const state = ctx.getState();
  const cleanName = payload.name.trim();
  if (cleanName.length === 0) {
    return { ok: false, message: "Vui lòng nhập tên nguyên liệu." };
  }
  const targetWh = state.warehouses.find((w) => w.id === payload.warehouseId);
  const branchWhIds = new Set(
    targetWh
      ? state.warehouses
          .filter((w) => w.branchId === targetWh.branchId)
          .map((w) => w.id)
      : [payload.warehouseId],
  );
  const duplicateIng = state.ingredients.some(
    (i) =>
      branchWhIds.has(i.warehouseId) &&
      i.name.trim().toLowerCase() === cleanName.toLowerCase(),
  );
  if (duplicateIng) {
    return {
      ok: false,
      message: `Nguyên liệu "${cleanName}" đã tồn tại trong kho chi nhánh.`,
    };
  }
  const created: Ingredient = {
    id: `ING-${Math.floor(100 + Math.random() * 900)}`,
    warehouseId: payload.warehouseId,
    name: cleanName,
    category: payload.category?.trim() || "Khác",
    unit: payload.unit.trim() || "KG",
    physical: Math.max(0, payload.physical),
    hold: 0,
    consumedToday: 0,
    minThreshold: Math.max(0, payload.minThreshold),
    primaryExpiryDate: payload.primaryExpiryDate?.trim() || undefined,
    openedShelfLifeHours:
      payload.openedShelfLifeHours !== undefined &&
      payload.openedShelfLifeHours > 0
        ? payload.openedShelfLifeHours
        : 48,
  };
  ctx.saveState({
    ...state,
    ingredients: [...state.ingredients, created],
  });
  return {
    ok: true,
    message: `Đã thêm nguyên liệu "${cleanName}".`,
    data: created,
  };
}

/** Adds a storage warehouse. */
export function addWarehouse(
  ctx: ServiceContext,
  branchId: string,
  name: string,
  storageType: string,
): OperationResult<Warehouse> {
  const state = ctx.getState();
  if (name.trim().length === 0) {
    return { ok: false, message: "Vui lòng nhập tên kho lưu trữ." };
  }
  const created: Warehouse = {
    id: `WH-${Math.floor(100 + Math.random() * 900)}`,
    branchId,
    name: name.trim(),
    storageType: storageType.trim() || "Kho tổng hợp",
  };
  ctx.saveState({ ...state, warehouses: [...state.warehouses, created] });
  return { ok: true, message: `Đã thêm kho "${created.name}".`, data: created };
}

/** Registers a new signed supplier for procurement & stock intake. */

/** Finalizes the end-of-day stocktake. */
export function finalizeEndOfDayStocktake(
  ctx: ServiceContext,
  countedMap: Map<string, number>,
  branchId?: string,
  closedBy?: string,
): OperationResult<StocktakeRecord | null> {
  const state = ctx.getState();
  const targetBranchId = branchId ?? state.activeBranchId;
  const branchName =
    state.branches.find((b) => b.id === targetBranchId)?.name ?? targetBranchId;
  const occupiedAtBranch = state.tables.filter(
    (t) => t.branchId === targetBranchId && t.status === "OCCUPIED",
  ).length;
  if (occupiedAtBranch > 0) {
    return {
      ok: false,
      message:
        `${branchName} còn ${occupiedAtBranch} bàn đang phục vụ. ` +
        "Vui lòng thanh toán và đóng hết bàn trước khi chốt kiểm kê cuối ngày.",
    };
  }

  const branchWhIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === targetBranchId)
      .map((w) => w.id),
  );

  let totalItems = 0;
  let discrepancyCount = 0;
  const varianceLabels: string[] = [];

  const nextIngredients = state.ingredients.map((ing): Ingredient => {
    if (!branchWhIds.has(ing.warehouseId)) {
      return ing;
    }
    totalItems += 1;
    const customCount = countedMap.get(ing.id);
    const expectedAfterConsume = Math.max(
      0,
      Number((ing.physical - ing.consumedToday).toFixed(3)),
    );
    const finalPhysical =
      customCount !== undefined && customCount >= 0
        ? Number(customCount.toFixed(3))
        : expectedAfterConsume;
    const diff = Number((finalPhysical - expectedAfterConsume).toFixed(3));
    if (Math.abs(diff) > 0) {
      discrepancyCount += 1;
      const sign = diff > 0 ? "+" : "";
      varianceLabels.push(`${ing.name} (${sign}${diff} ${ing.unit})`);
    }
    return {
      ...ing,
      physical: finalPhysical,
      consumedToday: 0,
    };
  });

  const preview = varianceLabels.slice(0, 3).join(", ");
  const suffix = varianceLabels.length > 3 ? "..." : "";
  const summary =
    discrepancyCount === 0
      ? "Khớp 100% tồn kho lý thuyết."
      : `Lệch ${discrepancyCount} mặt hàng: ${preview}${suffix}.`;

  const auditRecord: StocktakeRecord = {
    id: `KK-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: targetBranchId,
    closedAt: new Date().toISOString(),
    closedBy: closedBy?.trim() || "Quản lý chi nhánh",
    totalItems,
    discrepancyCount,
    summary,
  };

  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản lý Kho",
    `Chốt báo cáo kiểm kê ${auditRecord.id} (${branchName}): ${summary}`,
  );
  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    stocktakeHistory: [auditRecord, ...state.stocktakeHistory],
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã chốt & lưu báo cáo kiểm kê ${auditRecord.id} cho ${branchName}!`,
    data: auditRecord,
  };
}

/**
 * Adjusts the standard unit cost of an ingredient (HTTT/Admin governance) and
 * appends an immutable price audit log for branch managers.
 */
export function updateIngredientPrice(
  ctx: ServiceContext,
  payload: {
    /** Branch identifier where adjustment was recorded. */
    readonly branchId: string;
    /** Target ingredient identifier. */
    readonly ingredientId: string;
    /** New standard unit cost in VND. */
    readonly newUnitCost: number;
    /** Previous standard unit cost in VND. */
    readonly oldUnitCost: number;
    /** Reason for adjustment. */
    readonly reason: string;
    /** Full name of Admin/HTTT user who updated the price. */
    readonly updatedBy: string;
  },
): OperationResult<IngredientPriceLog> {
  const state = ctx.getState();
  const target = state.ingredients.find((i) => i.id === payload.ingredientId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy nguyên liệu." };
  }
  if (Number.isNaN(payload.newUnitCost) || payload.newUnitCost <= 0) {
    return { ok: false, message: "Đơn giá mới phải lớn hơn 0." };
  }
  const cleanReason = payload.reason.trim();
  if (cleanReason.length < 3) {
    return { ok: false, message: "Vui lòng nhập lý do điều chỉnh giá." };
  }

  const logItem: IngredientPriceLog = {
    id: `PRC-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    branchId: payload.branchId,
    ingredientId: target.id,
    ingredientName: target.name,
    unit: target.unit,
    oldUnitCost: payload.oldUnitCost,
    newUnitCost: Math.round(payload.newUnitCost),
    reason: cleanReason,
    updatedBy: payload.updatedBy,
    updatedAt: new Date().toISOString(),
  };

  const nextIngredients = state.ingredients.map((ing) =>
    ing.id === target.id
      ? { ...ing, standardUnitCost: Math.round(payload.newUnitCost) }
      : ing,
  );

  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    ingredientPriceLogs: [logItem, ...(state.ingredientPriceLogs ?? [])],
    activities: ctx.prependActivity(
      state.activities,
      "Bảng giá NVL",
      `${payload.updatedBy} điều chỉnh giá "${target.name}" từ ` +
        `${formatVnd(payload.oldUnitCost)} thành ` +
        `${formatVnd(logItem.newUnitCost)}.`,
    ),
  });

  return {
    ok: true,
    message:
      `Đã cập nhật giá chuẩn "${target.name}" thành ` +
      `${formatVnd(logItem.newUnitCost)}/${target.unit}.`,
    data: logItem,
  };
}
