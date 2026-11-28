import type {
  AccountStatus,
  Ingredient,
  MenuItem,
  OperationResult,
  OrderLine,
  PortalConfig,
  UserAccount,
  UserRole,
  Voucher,
} from "@/src/types/restaurant";
import type { Warehouse } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import type {
  CreateUserPayload,
  CreateVoucherPayload,
  ServiceContext,
  VoucherEvalResult,
} from "./types";
/** Creates a new promotional voucher campaign. */
export function createVoucher(
  ctx: ServiceContext,
  payload: CreateVoucherPayload,
): OperationResult<Voucher> {
  return upsertVoucher(ctx, payload);
}

/** Creates or updates a promotional voucher campaign with full validation. */
export function upsertVoucher(
  ctx: ServiceContext,
  payload: CreateVoucherPayload,
): OperationResult<Voucher> {
  const state = ctx.getState();
  const code = payload.code.trim().toUpperCase();
  if (code.length < 3) {
    return { ok: false, message: "Mã ưu đãi tối thiểu 3 ký tự." };
  }
  if (payload.discountValue <= 0) {
    return { ok: false, message: "Giá trị giảm phải lớn hơn 0." };
  }
  if (payload.discountType === "PERCENT" && payload.discountValue > 100) {
    return { ok: false, message: "Mức giảm phần trăm tối đa 100%." };
  }
  const validFrom = payload.validFrom?.trim() || "";
  const validUntil = payload.validUntil.trim();
  if (validFrom.length > 0 && validUntil.length > 0 && validFrom > validUntil) {
    return {
      ok: false,
      message: "Ngày bắt đầu không được lớn hơn ngày kết thúc.",
    };
  }

  const cleanMaxCap =
    payload.discountType === "PERCENT" &&
    payload.maxDiscountAmount !== undefined &&
    payload.maxDiscountAmount !== null &&
    payload.maxDiscountAmount > 0
      ? Math.round(payload.maxDiscountAmount)
      : null;
  const cleanBranch =
    payload.branchId && payload.branchId !== "ALL" ? payload.branchId : null;
  const isPublic = payload.isPublic !== false;

  if (payload.originalCode) {
    const orig = payload.originalCode.trim().toUpperCase();
    if (code !== orig && state.vouchers.some((v) => v.code === code)) {
      return { ok: false, message: `Mã ${code} đã tồn tại.` };
    }
    let updated: Voucher | undefined;
    const nextVouchers = state.vouchers.map((v): Voucher => {
      if (v.code !== orig) {
        return v;
      }
      updated = {
        ...v,
        code,
        campaignName: payload.campaignName.trim() || v.campaignName,
        discountType: payload.discountType,
        discountValue: payload.discountValue,
        maxDiscountAmount: cleanMaxCap,
        minOrderAmount: Math.max(0, payload.minOrderAmount),
        usageLimit: Math.max(
          v.heldCount + v.consumedCount,
          Math.max(1, payload.usageLimit),
        ),
        validFrom: validFrom || v.validFrom,
        validUntil: validUntil || v.validUntil,
        branchId: cleanBranch,
        isPublic,
      };
      return updated;
    });
    ctx.saveState({ ...state, vouchers: nextVouchers });
    return {
      ok: true,
      message: `Đã cập nhật chiến dịch ${code}.`,
      data: updated,
    };
  }

  if (state.vouchers.some((v) => v.code === code)) {
    return { ok: false, message: `Mã ${code} đã tồn tại.` };
  }
  const created: Voucher = {
    code,
    campaignName: payload.campaignName.trim() || "Chiến dịch ưu đãi",
    discountType: payload.discountType,
    discountValue: payload.discountValue,
    maxDiscountAmount: cleanMaxCap,
    minOrderAmount: Math.max(0, payload.minOrderAmount),
    usageLimit: Math.max(1, payload.usageLimit),
    heldCount: 0,
    consumedCount: 0,
    releasedCount: 0,
    validFrom: validFrom || new Date().toISOString().slice(0, 10),
    validUntil: validUntil || "2026-12-31",
    branchId: cleanBranch,
    isPublic,
    isActive: true,
  };
  ctx.saveState({ ...state, vouchers: [created, ...state.vouchers] });
  return {
    ok: true,
    message: `Đã phát hành mã ưu đãi ${code}.`,
    data: created,
  };
}

/** Deletes an unused voucher (blocks deletion if already redeemed/held). */
export function deleteVoucher(
  ctx: ServiceContext,
  code: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.vouchers.find((v) => v.code === code);
  if (!target) {
    return { ok: false, message: "Không tìm thấy mã ưu đãi." };
  }
  if (target.consumedCount > 0 || target.heldCount > 0) {
    return {
      ok: false,
      message:
        `Mã ${code} đã phát sinh lượt sử dụng — vui lòng dùng công tắc ` +
        "tạm tắt để giữ lịch sử đối soát.",
    };
  }
  const nextVouchers = state.vouchers.filter((v) => v.code !== code);
  ctx.saveState({ ...state, vouchers: nextVouchers });
  return { ok: true, message: `Đã xóa mã ưu đãi ${code}.` };
}

/** Toggles voucher activation switch. */
export function toggleVoucher(ctx: ServiceContext, code: string): void {
  const state = ctx.getState();
  const nextVouchers = state.vouchers.map((v) =>
    v.code === code ? { ...v, isActive: !v.isActive } : v,
  );
  ctx.saveState({ ...state, vouchers: nextVouchers });
}

/** Creates a new user account with default bitmask for chosen role. */
export function createUserAccount(
  ctx: ServiceContext,
  payload: CreateUserPayload,
): OperationResult<UserAccount> {
  const state = ctx.getState();
  const email = payload.email.trim().toLowerCase();
  if (email.length === 0 || payload.fullName.trim().length === 0) {
    return { ok: false, message: "Họ tên và email không được để trống." };
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, message: "Email này đã được sử dụng." };
  }
  const created: UserAccount = {
    id: `USR-${Math.floor(100 + Math.random() * 900)}`,
    email,
    phone: payload.phone.trim(),
    fullName: payload.fullName.trim(),
    role: payload.role,
    bitmask: payload.bitmask,
    status: "ACTIVE",
  };
  ctx.saveState({ ...state, users: [...state.users, created] });
  return {
    ok: true,
    message: `Đã tạo tài khoản cho ${created.fullName}.`,
    data: created,
  };
}

/** Updates a user's bitmask permissions and active/locked status. */
export function updateUserRbac(
  ctx: ServiceContext,
  userId: string,
  role: UserRole,
  bitmask: number,
  status: AccountStatus,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy người dùng." };
  }
  const nextUsers = state.users.map((u) =>
    u.id === userId ? { ...u, role, bitmask, status } : u,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Quản trị HTTT",
    `Cập nhật phân quyền (Bitmask ${bitmask}) cho ${target.fullName}.`,
  );
  ctx.saveState({
    ...state,
    users: nextUsers,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã lưu phân quyền cho ${target.fullName}.`,
  };
}

/** Deletes a non-self user account while preserving at least one ADMIN. */
export function deleteUserAccount(
  ctx: ServiceContext,
  userId: string,
  actorUserId: string,
): OperationResult<null> {
  if (userId === actorUserId) {
    return {
      ok: false,
      message: "Không thể tự xóa tài khoản đang đăng nhập.",
    };
  }
  const state = ctx.getState();
  const target = state.users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy người dùng." };
  }
  if (target.role === "ADMIN") {
    const adminCount = state.users.filter((u) => u.role === "ADMIN").length;
    if (adminCount <= 1) {
      return {
        ok: false,
        message: "Hệ thống phải giữ tối thiểu 1 tài khoản Quản trị HTTT.",
      };
    }
  }
  ctx.saveState({
    ...state,
    users: state.users.filter((u) => u.id !== userId),
    activities: ctx.prependActivity(
      state.activities,
      "Quản trị HTTT",
      `Đã xóa tài khoản ${target.fullName} (${target.email}).`,
    ),
  });
  return {
    ok: true,
    message: `Đã xóa tài khoản "${target.fullName}".`,
  };
}

/** Updates customer portal banner and announcement content. */
export function updatePortalConfig(
  ctx: ServiceContext,
  payload: PortalConfig,
): OperationResult<PortalConfig> {
  const state = ctx.getState();
  ctx.saveState({
    ...state,
    portalConfig: payload,
    activities: ctx.prependActivity(
      state.activities,
      "Cổng Khách hàng",
      "Đã cập nhật Banner & Thông báo trang chủ Khách hàng.",
    ),
  });
  return {
    ok: true,
    message: "Đã cập nhật Banner & Thông báo Trang chủ Khách hàng.",
    data: payload,
  };
}

/** Evaluates voucher eligibility, date/branch scope, and capped discount. */
export function evaluateVoucher(
  _ctx: ServiceContext,
  vouchers: readonly Voucher[],
  code: string | null,
  subtotal: number,
  branchId?: string,
): VoucherEvalResult {
  if (code === null || code.trim().length === 0) {
    return { ok: true, message: "", appliedCode: null, discountAmount: 0 };
  }
  const clean = code.trim().toUpperCase();
  const voucher = vouchers.find((v) => v.code === clean);
  if (!voucher || !voucher.isActive) {
    return {
      ok: false,
      message: "Mã khuyến mãi không tồn tại hoặc đã ngừng áp dụng.",
      appliedCode: null,
      discountAmount: 0,
    };
  }
  const todayYmd = new Date().toISOString().slice(0, 10);
  if (voucher.validFrom && todayYmd < voucher.validFrom) {
    return {
      ok: false,
      message: `Mã ${clean} chưa tới thời gian áp dụng.`,
      appliedCode: null,
      discountAmount: 0,
    };
  }
  if (todayYmd > voucher.validUntil) {
    return {
      ok: false,
      message: `Mã ${clean} đã hết hạn sử dụng.`,
      appliedCode: null,
      discountAmount: 0,
    };
  }
  if (voucher.branchId && branchId && voucher.branchId !== branchId) {
    return {
      ok: false,
      message: `Mã ${clean} không áp dụng tại chi nhánh hiện tại.`,
      appliedCode: null,
      discountAmount: 0,
    };
  }
  if (voucher.heldCount + voucher.consumedCount >= voucher.usageLimit) {
    return {
      ok: false,
      message: `Mã ${clean} đã hết lượt sử dụng.`,
      appliedCode: null,
      discountAmount: 0,
    };
  }
  if (subtotal < voucher.minOrderAmount) {
    return {
      ok: false,
      message: `Mã ${clean} áp dụng cho đơn từ ${formatVnd(voucher.minOrderAmount)}.`,
      appliedCode: null,
      discountAmount: 0,
    };
  }
  const uncappedDiscount =
    voucher.discountType === "PERCENT"
      ? (subtotal * voucher.discountValue) / 100
      : voucher.discountValue;
  const cappedByVoucher =
    voucher.discountType === "PERCENT" &&
    voucher.maxDiscountAmount !== undefined &&
    voucher.maxDiscountAmount !== null &&
    voucher.maxDiscountAmount > 0
      ? Math.min(uncappedDiscount, voucher.maxDiscountAmount)
      : uncappedDiscount;
  return {
    ok: true,
    message: `Đã áp dụng mã ${clean}.`,
    appliedCode: clean,
    discountAmount: Math.min(subtotal, Math.round(cappedByVoucher)),
  };
}

/** Aggregates BOM quantities required across order lines using Map safely. */
export function computeBomMap(
  _ctx: ServiceContext,
  lines: readonly OrderLine[],
  menuItems: readonly MenuItem[],
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const line of lines) {
    const dish = menuItems.find((m) => m.id === line.menuItemId);
    if (!dish) {
      continue;
    }
    for (const bom of dish.bom) {
      const needed = bom.baseQuantity * line.quantityFactor * line.quantity;
      const prev = totals.get(bom.ingredientId) ?? 0;
      totals.set(bom.ingredientId, Number((prev + needed).toFixed(3)));
    }
  }
  return totals;
}

/** Remaps global BOM ingredient IDs to the target branch's local warehouses. */
export function resolveBranchBomMap(
  ctx: ServiceContext,
  lines: readonly OrderLine[],
  menuItems: readonly MenuItem[],
  branchId: string,
  ingredients: readonly Ingredient[],
  warehouses: readonly Warehouse[],
): Map<string, number> {
  const baseMap = computeBomMap(ctx, lines, menuItems);
  const branchWhIds = new Set(
    warehouses.filter((w) => w.branchId === branchId).map((w) => w.id),
  );
  const resolved = new Map<string, number>();

  for (const [baseId, qty] of baseMap.entries()) {
    const baseIng = ingredients.find((i) => i.id === baseId);
    let targetId = baseId;
    if (baseIng && !branchWhIds.has(baseIng.warehouseId)) {
      const localIng = ingredients.find(
        (i) => branchWhIds.has(i.warehouseId) && i.name === baseIng.name,
      );
      if (localIng) {
        targetId = localIng.id;
      }
    }
    const prev = resolved.get(targetId) ?? 0;
    resolved.set(targetId, Number((prev + qty).toFixed(3)));
  }
  return resolved;
}
