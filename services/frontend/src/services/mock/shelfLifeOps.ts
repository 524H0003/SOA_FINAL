import type {
  Ingredient,
  LabelTemplateConfig,
  OperationResult,
  PrepTemplate,
  ShelfLifeLabel,
} from "@/src/types/restaurant";
import type { ServiceContext } from "./types";
/** Computes effective expiry ISO timestamp bounded by supplier primary expiry. */
export function resolveBoundedExpiryIso(
  _ctx: ServiceContext,
  targetMs: number,
  primaryExpiryDate?: string,
): string {
  if (!primaryExpiryDate) {
    return new Date(targetMs).toISOString();
  }
  const primaryEndMs = new Date(`${primaryExpiryDate}T23:59:59`).getTime();
  if (Number.isNaN(primaryEndMs)) {
    return new Date(targetMs).toISOString();
  }
  return new Date(Math.min(targetMs, primaryEndMs)).toISOString();
}

/** Admin/HTTT updates standard post-open hours & optional primary expiry date. */
export function updateIngredientShelfLifeRule(
  ctx: ServiceContext,
  ingredientId: string,
  openedShelfLifeHours: number,
  primaryExpiryDate?: string,
): OperationResult<Ingredient> {
  if (Number.isNaN(openedShelfLifeHours) || openedShelfLifeHours <= 0) {
    return { ok: false, message: "Số giờ chuẩn sau khui phải lớn hơn 0." };
  }
  const state = ctx.getState();
  const target = state.ingredients.find((i) => i.id === ingredientId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy nguyên liệu." };
  }
  const trimmedExpiry = primaryExpiryDate?.trim();
  const updated: Ingredient = {
    ...target,
    openedShelfLifeHours: Math.round(openedShelfLifeHours),
    primaryExpiryDate:
      primaryExpiryDate !== undefined
        ? trimmedExpiry || undefined
        : target.primaryExpiryDate,
  };
  const nextIngredients = state.ingredients.map((i) =>
    i.id === ingredientId ? updated : i,
  );
  ctx.saveState({ ...state, ingredients: nextIngredients });
  return {
    ok: true,
    message: `Đã cập nhật quy chuẩn & HSD (${updated.openedShelfLifeHours}h).`,
    data: updated,
  };
}

/** Admin/HTTT updates the thermal shelf-life label layout configuration. */
export function updateLabelTemplateConfig(
  ctx: ServiceContext,
  config: LabelTemplateConfig,
): OperationResult<LabelTemplateConfig> {
  const cleanHeader = config.headerTitle.trim() || "LẨU À LA CARTE";
  const nextConfig: LabelTemplateConfig = {
    headerTitle: cleanHeader,
    showTypeBadge: config.showTypeBadge,
    showStartedAt: config.showStartedAt,
    showCreatedBy: config.showCreatedBy,
    storageNote: config.storageNote.trim(),
  };
  const state = ctx.getState();
  ctx.saveState({ ...state, labelTemplateConfig: nextConfig });
  return {
    ok: true,
    message: "Đã lưu cấu hình mẫu tem Date.",
    data: nextConfig,
  };
}

/** Admin/HTTT creates or updates a standardized semi-finished prep template. */
export function upsertPrepTemplate(
  ctx: ServiceContext,
  payload: {
    /** Optional template id when editing existing record. */
    readonly id?: string;
    /** Semi-finished prep batch name. */
    readonly name: string;
    /** Source ingredient id limiting max shelf-life. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard shelf-life hours after preparation. */
    readonly prepShelfLifeHours: number;
  },
): OperationResult<PrepTemplate> {
  const cleanName = payload.name.trim();
  if (cleanName.length === 0) {
    return { ok: false, message: "Vui lòng nhập tên bán thành phẩm." };
  }
  if (
    Number.isNaN(payload.prepShelfLifeHours) ||
    payload.prepShelfLifeHours <= 0
  ) {
    return { ok: false, message: "Số giờ chuẩn BTP phải lớn hơn 0." };
  }
  const state = ctx.getState();
  const srcIng = state.ingredients.find(
    (i) => i.id === payload.sourceIngredientId,
  );
  if (!srcIng) {
    return { ok: false, message: "Vui lòng chọn nguyên liệu gốc cấu thành." };
  }
  const templateId =
    payload.id ?? `PREP-${Math.floor(100 + Math.random() * 900)}`;
  const nextItem: PrepTemplate = {
    id: templateId,
    name: cleanName,
    sourceIngredientId: srcIng.id,
    sourceIngredientName: srcIng.name,
    unit: payload.unit.trim() || "Khay",
    prepShelfLifeHours: Math.round(payload.prepShelfLifeHours),
  };
  const exists = state.prepTemplates.some((t) => t.id === templateId);
  const nextTemplates = exists
    ? state.prepTemplates.map((t) => (t.id === templateId ? nextItem : t))
    : [...state.prepTemplates, nextItem];
  ctx.saveState({ ...state, prepTemplates: nextTemplates });
  return {
    ok: true,
    message: `Đã lưu chuẩn BTP "${cleanName}".`,
    data: nextItem,
  };
}

/**
 * Kitchen opens a raw ingredient package and prints a secondary shelf-life
 * label.
 */
export function openIngredientPackage(
  ctx: ServiceContext,
  ingredientId: string,
  batchQtyLabel: string,
  deductStockQty: number,
  staffName: string,
): OperationResult<ShelfLifeLabel> {
  const state = ctx.getState();
  const ing = state.ingredients.find((i) => i.id === ingredientId);
  if (!ing) {
    return { ok: false, message: "Không tìm thấy nguyên liệu." };
  }
  const cleanQtyLabel = batchQtyLabel.trim();
  if (cleanQtyLabel.length === 0 || deductStockQty <= 0) {
    return { ok: false, message: "Vui lòng nhập số lượng khui hợp lệ (> 0)." };
  }
  if (ing.primaryExpiryDate) {
    const primaryEnd = new Date(`${ing.primaryExpiryDate}T23:59:59`).getTime();
    if (!Number.isNaN(primaryEnd) && Date.now() > primaryEnd) {
      return {
        ok: false,
        message: `Lô "${ing.name}" đã quá HSD gốc NCC (${ing.primaryExpiryDate}).`,
      };
    }
  }
  const nowMs = Date.now();
  const hours = ing.openedShelfLifeHours ?? 48;
  const effectiveExpiryAt = resolveBoundedExpiryIso(
    ctx,
    nowMs + hours * 3600000,
    ing.primaryExpiryDate,
  );
  const label: ShelfLifeLabel = {
    id: `LBL-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: state.activeBranchId,
    labelType: "RAW_OPENED",
    ingredientId: ing.id,
    itemName: ing.name,
    batchQtyLabel: cleanQtyLabel,
    deductStockQty: Number(deductStockQty.toFixed(3)),
    unit: ing.unit,
    startedAt: new Date(nowMs).toISOString(),
    effectiveExpiryAt,
    status: "ACTIVE",
    createdBy: staffName,
  };
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Bếp",
    `Khui bao bì "${ing.name}" (${cleanQtyLabel}), dán tem hạn ${hours}h.`,
  );
  ctx.saveState({
    ...state,
    shelfLifeLabels: [label, ...state.shelfLifeLabels],
    activities: nextActivities,
  });
  return { ok: true, message: "Đã dán tem khui bao bì.", data: label };
}

/** Kitchen records a semi-finished prep batch bounded by source ingredient date. */
export function createPrepBatchLabel(
  ctx: ServiceContext,
  templateId: string,
  batchQtyLabel: string,
  deductStockQty: number,
  staffName: string,
): OperationResult<ShelfLifeLabel> {
  const state = ctx.getState();
  const tpl = state.prepTemplates.find((t) => t.id === templateId);
  if (!tpl) {
    return { ok: false, message: "Không tìm thấy chuẩn bán thành phẩm." };
  }
  const cleanQtyLabel = batchQtyLabel.trim();
  if (cleanQtyLabel.length === 0 || deductStockQty <= 0) {
    return { ok: false, message: "Vui lòng nhập định lượng mẻ BTP (> 0)." };
  }
  const srcIng = state.ingredients.find((i) => i.id === tpl.sourceIngredientId);
  const nowMs = Date.now();
  const targetMs = nowMs + tpl.prepShelfLifeHours * 3600000;
  const activeOpenedSource = state.shelfLifeLabels
    .filter(
      (l) =>
        l.branchId === state.activeBranchId &&
        l.ingredientId === tpl.sourceIngredientId &&
        l.status === "ACTIVE",
    )
    .sort(
      (a, b) =>
        new Date(a.effectiveExpiryAt).getTime() -
        new Date(b.effectiveExpiryAt).getTime(),
    )
    .at(0);
  let boundedIso = resolveBoundedExpiryIso(
    ctx,
    targetMs,
    srcIng?.primaryExpiryDate,
  );
  if (activeOpenedSource) {
    const srcLabelMs = new Date(activeOpenedSource.effectiveExpiryAt).getTime();
    if (
      !Number.isNaN(srcLabelMs) &&
      srcLabelMs < new Date(boundedIso).getTime()
    ) {
      boundedIso = activeOpenedSource.effectiveExpiryAt;
    }
  }
  const label: ShelfLifeLabel = {
    id: `LBL-${Math.floor(1000 + Math.random() * 9000)}`,
    branchId: state.activeBranchId,
    labelType: "PREP_BATCH",
    ingredientId: tpl.sourceIngredientId,
    prepTemplateId: tpl.id,
    itemName: tpl.name,
    batchQtyLabel: cleanQtyLabel,
    deductStockQty: Number(deductStockQty.toFixed(3)),
    unit: srcIng?.unit ?? tpl.unit,
    startedAt: new Date(nowMs).toISOString(),
    effectiveExpiryAt: boundedIso,
    status: "ACTIVE",
    createdBy: staffName,
  };
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Bếp",
    `Sơ chế mẻ BTP "${tpl.name}" (${cleanQtyLabel}).`,
  );
  ctx.saveState({
    ...state,
    shelfLifeLabels: [label, ...state.shelfLifeLabels],
    activities: nextActivities,
  });
  return { ok: true, message: "Đã tạo tem Bán thành phẩm.", data: label };
}

/** Kitchen isolates expired/damaged batch and reports it for Manager approval. */
export function reportLabelForDisposal(
  ctx: ServiceContext,
  labelId: string,
  disposalNote: string,
): OperationResult<ShelfLifeLabel> {
  const state = ctx.getState();
  const target = state.shelfLifeLabels.find((l) => l.id === labelId);
  if (!target || target.status !== "ACTIVE") {
    return { ok: false, message: "Chỉ báo hủy được tem đang sử dụng." };
  }
  const cleanNote =
    disposalNote.trim() || "Quá hạn sử dụng — Bếp ngưng dùng, chờ Quản lý hủy.";
  const updated: ShelfLifeLabel = {
    ...target,
    status: "PENDING_DISPOSAL",
    disposalNote: cleanNote,
    reportedAt: new Date().toISOString(),
  };
  const nextLabels = state.shelfLifeLabels.map((l) =>
    l.id === labelId ? updated : l,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Bếp",
    `Báo ngưng dùng & chờ hủy "${target.itemName}" (${target.batchQtyLabel}).`,
  );
  ctx.saveState({
    ...state,
    shelfLifeLabels: nextLabels,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: "Đã chuyển chờ Quản lý duyệt hủy.",
    data: updated,
  };
}

/**
 * Manager or Admin disposes an expired/damaged shelf-life batch and deducts
 * stock.
 */
export function approveLabelDisposal(
  ctx: ServiceContext,
  labelId: string,
  managerName: string,
): OperationResult<ShelfLifeLabel> {
  const state = ctx.getState();
  const target = state.shelfLifeLabels.find((l) => l.id === labelId);
  if (!target || target.status === "DISPOSED") {
    return { ok: false, message: "Tem này đã được đóng hoặc hủy trước đó." };
  }
  const updated: ShelfLifeLabel = {
    ...target,
    status: "DISPOSED",
    disposedBy: managerName,
    disposedAt: new Date().toISOString(),
  };
  const nextLabels = state.shelfLifeLabels.map((l) =>
    l.id === labelId ? updated : l,
  );
  const nextIngredients = state.ingredients.map((ing) => {
    if (ing.id !== target.ingredientId) {
      return ing;
    }
    const nextPhysical = Math.max(
      0,
      Number((ing.physical - target.deductStockQty).toFixed(3)),
    );
    return { ...ing, physical: nextPhysical };
  });
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản lý Kho",
    `Duyệt hủy "${target.itemName}" (-${target.deductStockQty} ${target.unit}).`,
  );
  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    shelfLifeLabels: nextLabels,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã duyệt hủy & trừ ${target.deductStockQty} ${target.unit} khỏi kho.`,
    data: updated,
  };
}

/** Records physical stock waste/spoilage, deducts stock, and logs for HTTT. */
