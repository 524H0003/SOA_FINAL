import type {
  BomItem,
  Branch,
  CustomerReview,
  ItemModifier,
  MenuItem,
  OperationResult,
  ShelfLifeLabel,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import type { Warehouse } from "@/src/types/restaurant";
import type { ServiceContext, UpsertMenuItemPayload } from "./types";
/** Toggles menu item availability. */
export function toggleMenuItemAvailability(
  ctx: ServiceContext,
  menuId: string,
): void {
  const state = ctx.getState();
  const target = state.menuItems.find((m) => m.id === menuId);
  const nextItems = state.menuItems.map((m) =>
    m.id === menuId ? { ...m, isAvailable: !m.isAvailable } : m,
  );
  const label = target && target.isAvailable ? "tạm hết" : "đang bán";
  const nextActivities = target
    ? ctx.prependActivity(
        state.activities,
        "Quản lý",
        `Cập nhật món "${target.name}" sang trạng thái ${label}.`,
      )
    : state.activities;
  ctx.saveState({
    ...state,
    menuItems: nextItems,
    activities: nextActivities,
  });
}

/** Creates or updates a hotpot menu dish. */
export function upsertMenuItem(
  ctx: ServiceContext,
  payload: UpsertMenuItemPayload,
): OperationResult<MenuItem> {
  const state = ctx.getState();
  const cleanName = payload.name.trim();
  if (cleanName.length === 0 || payload.price < 0) {
    return { ok: false, message: "Tên món và giá bán phải hợp lệ." };
  }
  const duplicateDish = state.menuItems.some(
    (m) =>
      m.id !== payload.id &&
      m.name.trim().toLowerCase() === cleanName.toLowerCase(),
  );
  if (duplicateDish) {
    return {
      ok: false,
      message: `Món "${cleanName}" đã tồn tại trong thực đơn.`,
    };
  }

  const cleanImage = payload.imageUrl?.trim() || undefined;

  if (payload.id) {
    let updated: MenuItem | undefined;
    const nextMenu = state.menuItems.map((m): MenuItem => {
      if (m.id !== payload.id) {
        return m;
      }
      updated = {
        ...m,
        name: cleanName,
        category: payload.category,
        station: payload.station,
        price: payload.price,
        description: payload.description.trim(),
        imageUrl: cleanImage,
        badge: payload.badge,
      };
      return updated;
    });
    ctx.saveState({ ...state, menuItems: nextMenu });
    return {
      ok: true,
      message: `Đã cập nhật món "${cleanName}".`,
      data: updated,
    };
  }

  const newItem: MenuItem = {
    id: `MENU-${Math.floor(100 + Math.random() * 900)}`,
    category: payload.category,
    station: payload.station,
    name: cleanName,
    description: payload.description.trim() || "Món lẩu đặc biệt tại nhà hàng.",
    price: payload.price,
    isAvailable: true,
    imageUrl: cleanImage,
    badge: payload.badge,
    modifiers: [
      {
        id: "MOD-1",
        name: "Tiêu chuẩn",
        quantityFactor: 1,
        additionalPrice: 0,
      },
      {
        id: "MOD-2",
        name: "Phần lớn",
        quantityFactor: 1.4,
        additionalPrice: 45000,
      },
    ],
    bom: [],
  };
  ctx.saveState({
    ...state,
    menuItems: [...state.menuItems, newItem],
  });
  return { ok: true, message: `Đã thêm món "${cleanName}".`, data: newItem };
}

/** Updates BOM ingredients, optional SOP steps & portion modifiers for a dish. */
export function updateMenuBom(
  ctx: ServiceContext,
  menuId: string,
  bom: readonly BomItem[],
  recipeSteps?: readonly string[],
  modifiers?: readonly ItemModifier[],
): OperationResult<null> {
  const state = ctx.getState();
  const cleanedSteps = recipeSteps
    ?.map((s) => s.trim())
    .filter((s) => s.length > 0);
  const nextMenu = state.menuItems.map((m) =>
    m.id === menuId
      ? {
          ...m,
          bom,
          ...(recipeSteps !== undefined ? { recipeSteps: cleanedSteps } : {}),
          ...(modifiers !== undefined ? { modifiers } : {}),
        }
      : m,
  );
  ctx.saveState({ ...state, menuItems: nextMenu });
  return {
    ok: true,
    message: "Đã cập nhật công thức & định mức nguyên liệu (BOM).",
  };
}

/** Adds a new restaurant branch along with default cold & dry warehouses. */
export function addBranch(
  ctx: ServiceContext,
  name: string,
  address: string,
  phone: string,
): OperationResult<Branch> {
  const state = ctx.getState();
  const cleanName = name.trim();
  if (cleanName.length === 0) {
    return { ok: false, message: "Vui lòng nhập tên chi nhánh." };
  }
  const created: Branch = {
    id: `CN-${Math.floor(10 + Math.random() * 89)}`,
    name: cleanName,
    address: address.trim(),
    phone: phone.trim(),
    isActive: true,
  };
  const whSuffix = Math.floor(100 + Math.random() * 900);
  const defaultCold: Warehouse = {
    id: `WH-${whSuffix}-COLD`,
    branchId: created.id,
    name: `Kho lạnh — ${cleanName}`,
    storageType: "Kho lạnh bảo quản thịt & hải sản",
  };
  const defaultDry: Warehouse = {
    id: `WH-${whSuffix}-DRY`,
    branchId: created.id,
    name: `Kho khô — ${cleanName}`,
    storageType: "Kho khô & gia vị lẩu",
  };
  ctx.saveState({
    ...state,
    branches: [...state.branches, created],
    warehouses: [...state.warehouses, defaultCold, defaultDry],
  });
  return {
    ok: true,
    message: `Đã thêm chi nhánh ${created.name}.`,
    data: created,
  };
}

/** Adds a new inventory ingredient or warehouse batch intake. */

/** Records a waste disposal entry. */
export function recordWasteDisposal(
  ctx: ServiceContext,
  payload: {
    /** Branch identifier where disposal occurred. */
    readonly branchId: string;
    /** Disposing ingredient identifier. */
    readonly ingredientId: string;
    /** Positive quantity to deduct from warehouse physical stock. */
    readonly quantity: number;
    /** Categorized reason label. */
    readonly reasonCategory: string;
    /** Mandatory detailed reason for HTTT audit. */
    readonly reasonDetail: string;
    /** Manager full name recording the disposal. */
    readonly staffName: string;
  },
): OperationResult<WasteDisposalRecord> {
  if (Number.isNaN(payload.quantity) || payload.quantity <= 0) {
    return { ok: false, message: "Số lượng xuất hủy phải lớn hơn 0." };
  }
  const cleanDetail = payload.reasonDetail.trim();
  if (cleanDetail.length === 0) {
    return {
      ok: false,
      message: "Vui lòng nhập chi tiết lý do hủy để HTTT đối soát.",
    };
  }
  const state = ctx.getState();
  const target = state.ingredients.find((i) => i.id === payload.ingredientId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy nguyên liệu." };
  }
  const deductedQty = Number(payload.quantity.toFixed(3));
  if (deductedQty > target.physical) {
    return {
      ok: false,
      message:
        `Số lượng hủy vượt quá tồn kho hiện tại ` +
        `(${target.physical} ${target.unit}).`,
    };
  }
  const nextIngredients = state.ingredients.map((ing) => {
    if (ing.id !== target.id) {
      return ing;
    }
    const nextPhysical = Math.max(
      0,
      Number((ing.physical - deductedQty).toFixed(3)),
    );
    return { ...ing, physical: nextPhysical };
  });
  const record: WasteDisposalRecord = {
    id: `WST-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: payload.branchId,
    ingredientId: target.id,
    ingredientName: target.name,
    quantity: deductedQty,
    unit: target.unit,
    reasonCategory: payload.reasonCategory.trim() || "Lý do khác",
    reasonDetail: cleanDetail,
    createdBy: payload.staffName,
    createdAt: new Date().toISOString(),
  };
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Xuất hủy Kho",
    `Hủy ${deductedQty} ${target.unit} "${target.name}" ` +
      `(${record.reasonCategory}: ${cleanDetail}).`,
  );
  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    wasteRecords: [record, ...(state.wasteRecords ?? [])],
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã xuất hủy -${deductedQty} ${target.unit} "${target.name}".`,
    data: record,
  };
}

/** Submits a customer dining rating and comment into branch review stream. */
export function submitCustomerReview(
  ctx: ServiceContext,
  payload: {
    /** Branch identifier where dining occurred. */
    readonly branchId: string;
    /** Dining table number. */
    readonly tableNumber: string;
    /** Star rating from 1 to 5. */
    readonly rating: number;
    /** Selected compliment or feedback topic. */
    readonly topic: string;
    /** Customer comment text. */
    readonly comment: string;
  },
): OperationResult<CustomerReview> {
  const state = ctx.getState();
  const clampedRating = Math.max(1, Math.min(5, Math.round(payload.rating)));
  const review: CustomerReview = {
    id: `REV-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: payload.branchId,
    tableNumber: payload.tableNumber,
    rating: clampedRating,
    topic: payload.topic.trim() || "Trải nghiệm chung",
    comment:
      payload.comment.trim() || `Khách hàng đánh giá ${clampedRating} sao.`,
    createdAt: new Date().toISOString(),
  };
  ctx.saveState({
    ...state,
    reviews: [review, ...state.reviews],
  });
  return {
    ok: true,
    message: "Cảm ơn quý khách đã gửi đánh giá!",
    data: review,
  };
}

/** Admin/HTTT cancels an erroneously printed active shelf-life label. */
export function cancelShelfLifeLabelByAdmin(
  ctx: ServiceContext,
  labelId: string,
  adminName: string,
): OperationResult<ShelfLifeLabel> {
  const state = ctx.getState();
  const target = state.shelfLifeLabels.find((l) => l.id === labelId);
  if (!target || target.status === "DISPOSED") {
    return { ok: false, message: "Không tìm thấy tem đang hoạt động." };
  }
  const updated: ShelfLifeLabel = {
    ...target,
    status: "DISPOSED",
    disposalNote: "HTTT hủy tem trực tiếp (không trừ tồn kho).",
    disposedBy: adminName,
    disposedAt: new Date().toISOString(),
  };
  const nextLabels = state.shelfLifeLabels.map((l) =>
    l.id === labelId ? updated : l,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản trị HTTT",
    `Hủy tem "${target.itemName}" (${target.batchQtyLabel}).`,
  );
  ctx.saveState({
    ...state,
    shelfLifeLabels: nextLabels,
    activities: nextActivities,
  });
  return { ok: true, message: "Đã hủy tem thành công.", data: updated };
}

/** Toggles branch active status while guarding against disabling last branch. */
export function toggleBranchActive(
  ctx: ServiceContext,
  branchId: string,
): OperationResult<Branch> {
  const state = ctx.getState();
  const target = state.branches.find((b) => b.id === branchId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy chi nhánh." };
  }
  if (target.isActive) {
    const otherActive = state.branches.filter(
      (b) => b.id !== branchId && b.isActive,
    );
    if (otherActive.length === 0) {
      return {
        ok: false,
        message: "Không thể ngưng chi nhánh đang hoạt động duy nhất.",
      };
    }
  }
  const updated: Branch = { ...target, isActive: !target.isActive };
  const nextBranches = state.branches.map((b) =>
    b.id === branchId ? updated : b,
  );
  const nextActiveBranchId =
    !updated.isActive && state.activeBranchId === branchId
      ? (nextBranches.find((b) => b.isActive)?.id ?? state.activeBranchId)
      : state.activeBranchId;
  ctx.saveState({
    ...state,
    branches: nextBranches,
    activeBranchId: nextActiveBranchId,
  });
  return {
    ok: true,
    message: updated.isActive
      ? `Đã kích hoạt lại "${updated.name}".`
      : `Đã ngưng hoạt động "${updated.name}".`,
    data: updated,
  };
}

/** Deletes a newly created branch that has zero operational transactions. */
export function deleteBranch(
  ctx: ServiceContext,
  branchId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.branches.find((b) => b.id === branchId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy chi nhánh." };
  }
  if (state.branches.length <= 1) {
    return {
      ok: false,
      message: "Hệ thống phải giữ tối thiểu 1 chi nhánh.",
    };
  }
  const hasOrders = state.orders.some((o) => o.branchId === branchId);
  const hasPos = state.purchaseOrders.some((p) => p.branchId === branchId);
  const hasStocktake = state.stocktakeHistory.some(
    (s) => s.branchId === branchId,
  );
  if (hasOrders || hasPos || hasStocktake) {
    return {
      ok: false,
      message:
        "Chi nhánh đã phát sinh giao dịch/hóa đơn, chỉ được ngưng hoạt động.",
    };
  }
  const nextBranches = state.branches.filter((b) => b.id !== branchId);
  const removedWhIds = new Set(
    state.warehouses.filter((w) => w.branchId === branchId).map((w) => w.id),
  );
  const nextActiveId =
    state.activeBranchId === branchId
      ? (nextBranches.find((b) => b.isActive)?.id ?? nextBranches[0]?.id ?? "")
      : state.activeBranchId;
  ctx.saveState({
    ...state,
    branches: nextBranches,
    activeBranchId: nextActiveId,
    warehouses: state.warehouses.filter((w) => w.branchId !== branchId),
    ingredients: state.ingredients.filter(
      (i) => !removedWhIds.has(i.warehouseId),
    ),
    tables: state.tables.filter((t) => t.branchId !== branchId),
  });
  return { ok: true, message: `Đã xóa chi nhánh "${target.name}".` };
}
