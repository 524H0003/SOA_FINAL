import type {
  DiningTable,
  Ingredient,
  OperationResult,
  OrderLine,
  OrderRecord,
  RestaurantState,
  Voucher,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import type { ServiceContext } from "./types";
import { evaluateVoucher, resolveBranchBomMap } from "./promoUserOps";

/** Pays a single order. */
export function paySingleOrder(
  ctx: ServiceContext,
  orderId: string,
  method: "PAID_ONLINE" | "PAID_CASH",
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy đơn hàng." };
  }
  if (target.paymentStatus !== "UNPAID") {
    return { ok: false, message: "Đơn hàng này đã được thanh toán." };
  }
  return applyPaymentBatch(ctx, state, [target], method);
}

/** Pays all unpaid orders belonging to the same dining table session. */
export function paySessionOrders(
  ctx: ServiceContext,
  sessionId: string,
  method: "PAID_ONLINE" | "PAID_CASH",
  voucherCode: string | null = null,
  tipAmount = 0,
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  const unpaid = state.orders.filter(
    (o) =>
      o.sessionId === sessionId &&
      o.status !== "CANCELLED" &&
      o.paymentStatus === "UNPAID",
  );
  if (unpaid.length === 0) {
    return {
      ok: false,
      message: "Phiên bàn này không có đơn nào đang chờ thanh toán.",
    };
  }
  return applyPaymentBatch(ctx, state, unpaid, method, voucherCode, tipAmount);
}

/**
 * Completes 1-step end-of-meal settlement: pays all unpaid rounds, completes
 * active KDS tickets for that session, and immediately frees the table.
 */
export function settleAndCloseSession(
  ctx: ServiceContext,
  sessionId: string,
  method: "PAID_ONLINE" | "PAID_CASH",
  voucherCode: string | null = null,
): OperationResult<OrderRecord> {
  const payRes = paySessionOrders(ctx, sessionId, method, voucherCode);
  if (!payRes.ok) {
    return payRes;
  }

  const updatedState = ctx.getState();
  const targetTable = updatedState.tables.find(
    (t) => t.activeSessionId === sessionId,
  );

  const nextOrders = updatedState.orders.map((ord): OrderRecord => {
    if (ord.sessionId !== sessionId || ord.status === "CANCELLED") {
      return ord;
    }
    if (
      ord.status === "PENDING_KITCHEN" ||
      ord.status === "PREPARING" ||
      ord.status === "SERVED"
    ) {
      return { ...ord, status: "COMPLETED" };
    }
    return ord;
  });

  const nextTables = updatedState.tables.map((tbl): DiningTable =>
    tbl.activeSessionId === sessionId
      ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
      : tbl,
  );

  const tableLabel = targetTable ? targetTable.tableNumber : sessionId;
  const nextActivities = ctx.prependActivity(
    updatedState.activities,
    "Phục vụ",
    `Hoàn tất thanh toán & trả bàn ${tableLabel} về trạng thái trống.`,
  );

  ctx.saveState({
    ...updatedState,
    orders: nextOrders,
    tables: nextTables,
    activities: nextActivities,
  });

  return {
    ...payRes,
    message: `${payRes.message} Bàn ${tableLabel} đã sẵn sàng đón khách.`,
  };
}

/** Creates a table service call notification sent to POS & Dashboard feed. */
export function createServiceCall(
  ctx: ServiceContext,
  branchId: string,
  tableNumber: string,
  requestType: string,
): OperationResult<null> {
  const state = ctx.getState();
  const callId = `CALL-${Math.floor(100 + Math.random() * 900)}`;
  const nextCalls = [
    {
      id: callId,
      branchId,
      tableNumber,
      requestType,
      createdAt: new Date().toISOString(),
      resolved: false,
    },
    ...state.serviceCalls,
  ];
  const nextActivities = ctx.prependActivity(
    state.activities,
    `Bàn ${tableNumber}`,
    `Yêu cầu hỗ trợ: ${requestType}.`,
  );
  ctx.saveState({
    ...state,
    serviceCalls: nextCalls,
    activities: nextActivities,
  });
  return {
    ok: true,
    message: `Đã gửi yêu cầu "${requestType}" tới nhân viên phục vụ.`,
  };
}

/** Marks a customer table service call as resolved by staff. */
export function resolveServiceCall(ctx: ServiceContext, callId: string): void {
  const state = ctx.getState();
  const nextCalls = state.serviceCalls.map((c) =>
    c.id === callId ? { ...c, resolved: true } : c,
  );
  ctx.saveState({ ...state, serviceCalls: nextCalls });
}

/** Toggles menu item availability on/off immediately. */

/**
 * Marks orders as paid, applies session voucher, and updates BOM/voucher
 * counts.
 */
export function applyPaymentBatch(
  ctx: ServiceContext,
  state: RestaurantState,
  targets: readonly OrderRecord[],
  method: "PAID_ONLINE" | "PAID_CASH",
  sessionVoucherCode: string | null = null,
  tipAmount = 0,
): OperationResult<OrderRecord> {
  const rawUnpaidTotal = targets.reduce((acc, o) => acc + o.finalTotal, 0);
  const sessionEval = evaluateVoucher(
    ctx,
    state.vouchers,
    sessionVoucherCode,
    rawUnpaidTotal,
    targets[0]?.branchId,
  );
  if (!sessionEval.ok) {
    return { ok: false, message: sessionEval.message };
  }

  const appliedSessionCode = sessionEval.appliedCode;
  let remainingDiscount = sessionEval.discountAmount;
  const receiptId = `RCP-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();
  const allLines: OrderLine[] = [];
  const updatedById = new Map<string, OrderRecord>();
  const heldReleaseMap = new Map<string, number>();
  const consumedAddMap = new Map<string, number>();
  let totalPaid = 0;

  for (let idx = 0; idx < targets.length; idx += 1) {
    const ord = targets[idx];
    const extraDiscount = Math.min(ord.finalTotal, remainingDiscount);
    remainingDiscount -= extraDiscount;

    const updatedFinal = Math.max(0, ord.finalTotal - extraDiscount);
    totalPaid += updatedFinal;

    for (const l of ord.lines) {
      allLines.push(l);
    }
    if (ord.voucherCode !== null) {
      heldReleaseMap.set(
        ord.voucherCode,
        (heldReleaseMap.get(ord.voucherCode) ?? 0) + 1,
      );
      consumedAddMap.set(
        ord.voucherCode,
        (consumedAddMap.get(ord.voucherCode) ?? 0) + 1,
      );
    }

    const nextVoucherCode =
      ord.voucherCode ?? (extraDiscount > 0 ? appliedSessionCode : null);
    updatedById.set(ord.id, {
      ...ord,
      discountAmount: ord.discountAmount + extraDiscount,
      finalTotal: updatedFinal,
      voucherCode: nextVoucherCode,
      paymentStatus: method,
      tipAmount: idx === 0 && tipAmount > 0 ? tipAmount : ord.tipAmount,
      paidAt: nowIso,
      receiptId,
    });
  }

  if (appliedSessionCode !== null && sessionEval.discountAmount > 0) {
    consumedAddMap.set(
      appliedSessionCode,
      (consumedAddMap.get(appliedSessionCode) ?? 0) + 1,
    );
  }

  const bomMap = resolveBranchBomMap(
    ctx,
    allLines,
    state.menuItems,
    targets[0].branchId,
    state.ingredients,
    state.warehouses,
  );
  const nextIngredients = state.ingredients.map((ing): Ingredient => {
    const qty = bomMap.get(ing.id) ?? 0;
    if (qty <= 0) {
      return ing;
    }
    return {
      ...ing,
      hold: Math.max(0, Number((ing.hold - qty).toFixed(3))),
      consumedToday: Number((ing.consumedToday + qty).toFixed(3)),
    };
  });

  const nextVouchers = state.vouchers.map((v): Voucher => {
    const heldRel = heldReleaseMap.get(v.code) ?? 0;
    const consAdd = consumedAddMap.get(v.code) ?? 0;
    if (heldRel <= 0 && consAdd <= 0) {
      return v;
    }
    return {
      ...v,
      heldCount: Math.max(0, v.heldCount - heldRel),
      consumedCount: v.consumedCount + consAdd,
    };
  });

  const nextOrders = state.orders.map(
    (o): OrderRecord => updatedById.get(o.id) ?? o,
  );

  const first = targets[0];
  const updatedFirst = updatedById.get(first.id) ?? {
    ...first,
    paymentStatus: method,
    receiptId,
  };
  const methodLabel = method === "PAID_CASH" ? "tiền mặt" : "trực tuyến";
  const actor = method === "PAID_CASH" ? "Phục vụ" : "Thanh toán";
  const payLogMsg =
    `Thu ${methodLabel} ${formatVnd(totalPaid)} ` +
    `cho bàn ${first.tableNumber} (${receiptId}).`;
  const nextActivities = ctx.prependActivity(
    state.activities,
    actor,
    payLogMsg,
  );

  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    vouchers: nextVouchers,
    orders: nextOrders,
    activities: nextActivities,
  });

  return {
    ok: true,
    message: `Thanh toán thành công ${formatVnd(totalPaid)} (${receiptId}).`,
    data: updatedFirst,
  };
}
