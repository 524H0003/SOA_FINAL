import type {
  DiningTable,
  OperationResult,
  TableSession,
} from "@/src/types/restaurant";
import type { ResolvedQrSession, ServiceContext } from "./types";
/** Resolves an active occupied dining table strictly from an opaque QR token. */
export function resolveSessionByQrToken(
  ctx: ServiceContext,
  token: string,
): ResolvedQrSession | null {
  const clean = token.trim();
  if (clean.length === 0) {
    return null;
  }
  const state = ctx.getState();
  const session = state.sessions.find((s) => s.qrToken === clean);
  if (!session) {
    return null;
  }
  const table = state.tables.find(
    (t) =>
      t.id === session.tableId &&
      t.status === "OCCUPIED" &&
      t.activeSessionId === session.id,
  );
  if (!table) {
    return null;
  }
  return { table, session };
}

/** Opens a new dining session on an available or reserved table. */
export function openTableSession(
  ctx: ServiceContext,
  tableId: string,
): OperationResult<TableSession> {
  const state = ctx.getState();
  const target = state.tables.find((t) => t.id === tableId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy bàn đã chọn." };
  }
  if (target.status === "OCCUPIED" && target.activeSessionId !== null) {
    return { ok: false, message: `Bàn ${target.tableNumber} đang có khách.` };
  }
  if (target.status === "OUT_OF_SERVICE") {
    return {
      ok: false,
      message: `Bàn ${target.tableNumber} đang tạm ngưng phục vụ.`,
    };
  }

  const sessionId = `SS-${Math.floor(100 + Math.random() * 900)}`;
  const tokenRand = Math.random().toString(36).slice(2, 10);
  const session: TableSession = {
    id: sessionId,
    qrToken: `hp_${target.tableNumber.toLowerCase()}_${tokenRand}`,
    branchId: target.branchId,
    tableId: target.id,
    openedAt: new Date().toISOString(),
    roundCount: 0,
  };

  const nextTables = state.tables.map((tbl): DiningTable =>
    tbl.id === tableId
      ? { ...tbl, status: "OCCUPIED", activeSessionId: sessionId }
      : tbl,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Phục vụ",
    `Mở phiên phục vụ ${sessionId} cho bàn ${target.tableNumber}.`,
  );

  ctx.saveState({
    ...state,
    tables: nextTables,
    sessions: [...state.sessions, session],
    activities: nextActivities,
  });

  return {
    ok: true,
    message: `Đã mở bàn ${target.tableNumber} sẵn sàng nhận khách.`,
    data: session,
  };
}

/** Closes an active table session after verifying no unpaid/active orders. */
export function closeTableSession(
  ctx: ServiceContext,
  tableId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.tables.find((t) => t.id === tableId);
  if (!target || target.activeSessionId === null) {
    return { ok: false, message: "Bàn hiện chưa mở phiên phục vụ." };
  }

  const sessionId = target.activeSessionId;
  const sessionOrders = state.orders.filter(
    (o) => o.sessionId === sessionId && o.status !== "CANCELLED",
  );
  const hasUnpaid = sessionOrders.some((o) => o.paymentStatus === "UNPAID");
  if (hasUnpaid) {
    return {
      ok: false,
      message: `Bàn ${target.tableNumber} vẫn còn đơn chưa thanh toán.`,
    };
  }
  const hasCooking = sessionOrders.some(
    (o) => o.status === "PENDING_KITCHEN" || o.status === "PREPARING",
  );
  if (hasCooking) {
    return {
      ok: false,
      message: `Bàn ${target.tableNumber} còn món bếp đang chuẩn bị.`,
    };
  }

  const nextTables = state.tables.map((tbl): DiningTable =>
    tbl.id === tableId
      ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
      : tbl,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Phục vụ",
    `Đóng phiên ${sessionId} và trả bàn ${target.tableNumber} về trạng thái trống.`,
  );

  ctx.saveState({
    ...state,
    tables: nextTables,
    activities: nextActivities,
  });
  return { ok: true, message: `Đã đóng phiên bàn ${target.tableNumber}.` };
}

/** Cancels a pre-booked table reservation and returns it to available state. */
export function cancelTableReservation(
  ctx: ServiceContext,
  tableId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.tables.find((t) => t.id === tableId);
  if (!target || target.status !== "RESERVED") {
    return {
      ok: false,
      message: "Bàn này hiện không ở trạng thái đặt trước.",
    };
  }

  const nextTables = state.tables.map((tbl): DiningTable =>
    tbl.id === tableId
      ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
      : tbl,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Phục vụ",
    `Hủy giữ chỗ đặt trước cho bàn ${target.tableNumber}.`,
  );

  ctx.saveState({
    ...state,
    tables: nextTables,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã hủy đặt trước và trả bàn ${target.tableNumber} về bàn trống.`,
  };
}

/** Adds a new dining table to the selected branch. */
export function addDiningTable(
  ctx: ServiceContext,
  branchId: string,
  tableNumber: string,
  areaName: string,
  capacity: number,
): OperationResult<DiningTable> {
  const state = ctx.getState();
  const cleanCode = tableNumber.trim().toUpperCase();
  if (cleanCode.length === 0) {
    return { ok: false, message: "Vui lòng nhập mã số bàn." };
  }
  const duplicate = state.tables.some(
    (t) => t.branchId === branchId && t.tableNumber === cleanCode,
  );
  if (duplicate) {
    return {
      ok: false,
      message: `Bàn ${cleanCode} đã tồn tại tại chi nhánh này.`,
    };
  }
  const created: DiningTable = {
    id: `TBL-${branchId}-${cleanCode}`,
    branchId,
    tableNumber: cleanCode,
    areaName: areaName.trim() || "Tầng 1",
    capacity: capacity > 0 ? capacity : 4,
    status: "AVAILABLE",
    activeSessionId: null,
  };
  ctx.saveState({ ...state, tables: [...state.tables, created] });
  return { ok: true, message: `Đã thêm bàn ${cleanCode}.`, data: created };
}

/** Updates table number, seating zone, and capacity for Admin governance. */
export function updateDiningTable(
  ctx: ServiceContext,
  tableId: string,
  payload: {
    /** Updated visible table number e.g. B07. */
    readonly tableNumber: string;
    /** Updated seating area name e.g. Tầng 1. */
    readonly areaName: string;
    /** Updated seating capacity (> 0). */
    readonly capacity: number;
  },
): OperationResult<DiningTable> {
  const state = ctx.getState();
  const target = state.tables.find((t) => t.id === tableId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy bàn cần cập nhật." };
  }
  const cleanCode = payload.tableNumber.trim().toUpperCase();
  if (cleanCode.length === 0) {
    return { ok: false, message: "Vui lòng nhập mã số bàn." };
  }
  const duplicate = state.tables.some(
    (t) =>
      t.id !== tableId &&
      t.branchId === target.branchId &&
      t.tableNumber === cleanCode,
  );
  if (duplicate) {
    return {
      ok: false,
      message: `Bàn ${cleanCode} đã tồn tại tại chi nhánh này.`,
    };
  }
  const updated: DiningTable = {
    ...target,
    tableNumber: cleanCode,
    areaName: payload.areaName.trim() || target.areaName,
    capacity:
      payload.capacity > 0 ? Math.round(payload.capacity) : target.capacity,
  };
  const nextTables = state.tables.map((t) => (t.id === tableId ? updated : t));
  ctx.saveState({ ...state, tables: nextTables });
  return { ok: true, message: `Đã cập nhật bàn ${cleanCode}.`, data: updated };
}

/** Deletes an unused available table from the branch floor map. */
export function deleteDiningTable(
  ctx: ServiceContext,
  tableId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.tables.find((t) => t.id === tableId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy bàn." };
  }
  if (target.status !== "AVAILABLE" || target.activeSessionId !== null) {
    return {
      ok: false,
      message: "Chỉ xóa được bàn đang trống và chưa có phiên phục vụ.",
    };
  }
  ctx.saveState({
    ...state,
    tables: state.tables.filter((t) => t.id !== tableId),
  });
  return { ok: true, message: `Đã xóa bàn ${target.tableNumber}.` };
}

/** Batch-renames a dining area across all tables belonging to a branch. */
export function renameTableArea(
  ctx: ServiceContext,
  branchId: string,
  oldAreaName: string,
  newAreaName: string,
): OperationResult<null> {
  const cleanNew = newAreaName.trim();
  if (cleanNew.length === 0) {
    return { ok: false, message: "Vui lòng nhập tên khu vực mới." };
  }
  const state = ctx.getState();
  const nextTables = state.tables.map((t) =>
    t.branchId === branchId && t.areaName === oldAreaName
      ? { ...t, areaName: cleanNew }
      : t,
  );
  ctx.saveState({ ...state, tables: nextTables });
  return {
    ok: true,
    message: `Đã cập nhật khu vực "${oldAreaName}" → "${cleanNew}".`,
  };
}
