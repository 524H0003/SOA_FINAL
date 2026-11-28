import type {
  Ingredient,
  OperationResult,
  PurchaseOrder,
  PurchaseOrderLine,
  Supplier,
} from "@/src/types/restaurant";
import type {
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  ServiceContext,
} from "./types";
/** Adds a new supplier. */
export function addSupplier(
  ctx: ServiceContext,
  payload: AddSupplierPayload,
): OperationResult<Supplier> {
  const state = ctx.getState();
  const cleanName = payload.name.trim();
  const cleanPhone = payload.phone.trim();
  if (cleanName.length === 0) {
    return { ok: false, message: "Vui lòng nhập tên nhà cung cấp." };
  }
  if (cleanPhone.length < 8) {
    return { ok: false, message: "Số điện thoại nhà cung cấp chưa hợp lệ." };
  }
  const created: Supplier = {
    id: `SUP-${Math.floor(10 + Math.random() * 89)}`,
    name: cleanName,
    phone: cleanPhone,
    category: payload.category.trim() || "Nguyên liệu thực phẩm",
    contractCode: payload.contractCode.trim().toUpperCase() || "HD-2026",
    isActive: true,
  };
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản lý Kho",
    `Ký kết thêm nhà cung cấp "${cleanName}" (${created.contractCode}).`,
  );
  ctx.saveState({
    ...state,
    suppliers: [...state.suppliers, created],
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã lưu nhà cung cấp "${cleanName}".`,
    data: created,
  };
}

/**
 * Creates a new supplier purchase order in PENDING status without modifying
 * physical stock until actual delivery is counted and posted.
 */
export function createPurchaseOrder(
  ctx: ServiceContext,
  payload: CreatePurchaseOrderPayload,
): OperationResult<PurchaseOrder> {
  const state = ctx.getState();
  const supplier = state.suppliers.find((s) => s.id === payload.supplierId);
  if (!supplier) {
    return { ok: false, message: "Vui lòng chọn nhà cung cấp đã ký kết." };
  }
  if (!payload.orderDate || !payload.expectedDate) {
    return {
      ok: false,
      message: "Vui lòng chọn ngày đặt hàng và ngày giao dự kiến.",
    };
  }
  if (payload.lines.length === 0) {
    return { ok: false, message: "Phiếu đặt hàng phải có ít nhất 1 mặt hàng." };
  }

  const poLines: PurchaseOrderLine[] = [];
  for (const line of payload.lines) {
    const ing = state.ingredients.find((i) => i.id === line.ingredientId);
    if (!ing) {
      return {
        ok: false,
        message: "Có nguyên liệu không hợp lệ trong phiếu đặt.",
      };
    }
    if (line.orderedQty <= 0) {
      return {
        ok: false,
        message: `Số lượng đặt cho "${ing.name}" phải lớn hơn 0.`,
      };
    }
    if (line.unitCost < 0) {
      return { ok: false, message: "Đơn giá nhập không được âm." };
    }
    poLines.push({
      ingredientId: ing.id,
      ingredientName: ing.name,
      unit: ing.unit,
      orderedQty: Number(line.orderedQty.toFixed(3)),
      receivedQty: 0,
      unitCost: Math.round(line.unitCost),
    });
  }

  const year = new Date().getFullYear();
  const poCode = `PO-${year}-${Math.floor(100 + Math.random() * 900)}`;
  const created: PurchaseOrder = {
    id: poCode,
    branchId: payload.branchId,
    supplierId: supplier.id,
    supplierName: supplier.name,
    orderDate: payload.orderDate,
    expectedDate: payload.expectedDate,
    receivedAt: null,
    status: "PENDING",
    note: payload.note.trim(),
    lines: poLines,
  };

  const nextActivities = ctx.prependActivity(
    state.activities,
    "Mua hàng & Kho",
    `Lập phiếu đặt ${poCode} gửi ${supplier.name} (${poLines.length} mặt hàng).`,
  );
  ctx.saveState({
    ...state,
    purchaseOrders: [created, ...state.purchaseOrders],
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã tạo phiếu đặt hàng ${poCode} — đang chờ nhà cung cấp giao.`,
    data: created,
  };
}

/**
 * Records actual hand-counted delivery quantities on a PENDING purchase order,
 * adds received amounts to physical warehouse stock, and posts the receipt.
 */
export function receivePurchaseOrder(
  ctx: ServiceContext,
  poId: string,
  receivedMap: ReadonlyMap<string, number>,
  expiryDatesMap?: ReadonlyMap<string, string>,
): OperationResult<PurchaseOrder> {
  const state = ctx.getState();
  const targetPo = state.purchaseOrders.find((p) => p.id === poId);
  if (!targetPo) {
    return { ok: false, message: "Không tìm thấy phiếu đặt hàng." };
  }
  if (targetPo.status !== "PENDING") {
    return { ok: false, message: "Phiếu này đã được nhập kho hoặc đã hủy." };
  }

  const updatedLines: PurchaseOrderLine[] = [];
  const addByIngredient = new Map<string, number>();
  for (const line of targetPo.lines) {
    const counted = receivedMap.get(line.ingredientId);
    if (counted === undefined || Number.isNaN(counted) || counted < 0) {
      return {
        ok: false,
        message: `Vui lòng nhập số đếm thực nhận hợp lệ cho "${line.ingredientName}".`,
      };
    }
    const normalized = Number(counted.toFixed(3));
    updatedLines.push({ ...line, receivedQty: normalized });
    addByIngredient.set(
      line.ingredientId,
      (addByIngredient.get(line.ingredientId) ?? 0) + normalized,
    );
  }

  const nextIngredients = state.ingredients.map((ing): Ingredient => {
    const added = addByIngredient.get(ing.id) ?? 0;
    const newExpiry = expiryDatesMap?.get(ing.id)?.trim() ?? "";
    if (added <= 0 && newExpiry.length === 0) {
      return ing;
    }
    return {
      ...ing,
      physical: Number((ing.physical + added).toFixed(3)),
      primaryExpiryDate:
        newExpiry.length > 0 ? newExpiry : ing.primaryExpiryDate,
    };
  });

  const postedPo: PurchaseOrder = {
    ...targetPo,
    status: "RECEIVED",
    receivedAt: new Date().toISOString(),
    lines: updatedLines,
  };
  const nextOrders = state.purchaseOrders.map((p) =>
    p.id === poId ? postedPo : p,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản lý Kho",
    `Đã kiểm đếm & post nhập kho phiếu ${poId} từ ${targetPo.supplierName}.`,
  );

  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    purchaseOrders: nextOrders,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã kiểm đếm & cộng tồn kho từ phiếu ${poId} thành công!`,
    data: postedPo,
  };
}

/** Cancels an active PENDING supplier purchase order. */
export function cancelPurchaseOrder(
  ctx: ServiceContext,
  poId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const targetPo = state.purchaseOrders.find((p) => p.id === poId);
  if (!targetPo || targetPo.status !== "PENDING") {
    return { ok: false, message: "Chỉ hủy được phiếu đang chờ giao hàng." };
  }
  const nextOrders = state.purchaseOrders.map((p): PurchaseOrder =>
    p.id === poId ? { ...p, status: "CANCELLED" } : p,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Mua hàng & Kho",
    `Đã hủy phiếu đặt hàng ${poId}.`,
  );
  ctx.saveState({
    ...state,
    purchaseOrders: nextOrders,
    activities: nextActivities,
  });
  return { ok: true, message: `Đã hủy phiếu đặt hàng ${poId}.` };
}

/**
 * Deducts physical inventory for a branch at end of day, resets daily
 * consumption, and saves a permanent StocktakeRecord report to storage.
 */
