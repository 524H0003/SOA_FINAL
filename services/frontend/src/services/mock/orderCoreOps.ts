import type {
  Ingredient,
  OperationResult,
  OrderLine,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  TableSession,
  Voucher,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import type { PlaceOrderParams, ServiceContext } from "./types";
import { computeAvailableStock } from "./types";
import { evaluateVoucher, resolveBranchBomMap } from "./promoUserOps";

/** Places a new order round, checks BOM stock, holds stock & voucher. */
export function placeOrder(
  ctx: ServiceContext,
  params: PlaceOrderParams,
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  if (params.items.length === 0) {
    return { ok: false, message: "Giỏ hàng hiện đang trống." };
  }

  const table = state.tables.find((t) => t.id === params.tableId);
  if (!table) {
    return { ok: false, message: "Không tìm thấy bàn đã chọn." };
  }

  if (table.status !== "OCCUPIED" || table.activeSessionId === null) {
    return {
      ok: false,
      message:
        "Bàn chưa được nhân viên mở phiên phục vụ. " +
        "Vui lòng quét mã QR tại bàn do nhân viên cung cấp.",
    };
  }

  const sessionId = table.activeSessionId;
  const sessionAlreadyPaid = state.orders.some(
    (o) =>
      o.sessionId === sessionId &&
      o.status !== "CANCELLED" &&
      o.paymentStatus !== "UNPAID",
  );
  if (sessionAlreadyPaid) {
    return {
      ok: false,
      message: "Phiên bàn này đã thanh toán hoàn tất. Không thể gọi thêm món!",
    };
  }
  const session = state.sessions.find((s) => s.id === sessionId);
  const roundNumber = session ? session.roundCount + 1 : 1;

  const lines: readonly OrderLine[] = params.items.map((item) => ({
    menuItemId: item.menuItemId,
    name: item.name,
    station: item.station,
    modifierName: item.modifierName,
    quantityFactor: item.quantityFactor,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    note: item.note,
  }));

  const bomMap = resolveBranchBomMap(
    ctx,
    lines,
    state.menuItems,
    table.branchId,
    state.ingredients,
    state.warehouses,
  );
  for (const [ingId, needed] of bomMap.entries()) {
    const ing = state.ingredients.find((i) => i.id === ingId);
    if (!ing) {
      continue;
    }
    const avail = computeAvailableStock(ing);
    if (avail < needed) {
      return {
        ok: false,
        message: `Kho không đủ ${ing.name} (còn ${avail} ${ing.unit}).`,
      };
    }
  }

  const subtotal = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  );
  const discountEval = evaluateVoucher(
    ctx,
    state.vouchers,
    params.voucherCode,
    subtotal,
    table.branchId,
  );
  if (!discountEval.ok) {
    return { ok: false, message: discountEval.message };
  }

  const appliedCode = discountEval.appliedCode;
  const discountAmount = discountEval.discountAmount;
  const finalTotal = Math.max(0, subtotal - discountAmount);
  const orderId = `ORD-${state.orderSequence}`;
  const paymentStatus: PaymentStatus = params.payOnlineNow
    ? "PAID_ONLINE"
    : "UNPAID";
  const receiptId = params.payOnlineNow ? `RCP-${state.orderSequence}` : null;

  const newOrder: OrderRecord = {
    id: orderId,
    branchId: table.branchId,
    tableId: table.id,
    tableNumber: table.tableNumber,
    sessionId,
    roundNumber,
    lines,
    subtotal,
    voucherCode: appliedCode,
    discountAmount,
    finalTotal,
    status: "PENDING_KITCHEN",
    paymentStatus,
    ingredientsPicked: false,
    createdAt: new Date().toISOString(),
    receiptId,
  };

  const nextIngredients = state.ingredients.map((ing): Ingredient => {
    const req = bomMap.get(ing.id) ?? 0;
    if (req <= 0) {
      return ing;
    }
    if (params.payOnlineNow) {
      return {
        ...ing,
        consumedToday: Number((ing.consumedToday + req).toFixed(3)),
      };
    }
    return { ...ing, hold: Number((ing.hold + req).toFixed(3)) };
  });

  const nextVouchers = state.vouchers.map((v): Voucher => {
    if (appliedCode === null || v.code !== appliedCode) {
      return v;
    }
    if (params.payOnlineNow) {
      return { ...v, consumedCount: v.consumedCount + 1 };
    }
    return { ...v, heldCount: v.heldCount + 1 };
  });

  const nextSessions = state.sessions.map((s): TableSession =>
    s.id === sessionId ? { ...s, roundCount: roundNumber } : s,
  );

  const payText = params.payOnlineNow
    ? "đã thanh toán Online"
    : "thu sau tại bàn";
  const summaryText =
    `Bàn ${table.tableNumber} gửi đơn #${orderId} ` +
    `(Đợt ${roundNumber}) — ${formatVnd(finalTotal)} (${payText}).`;
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Khách hàng",
    summaryText,
  );

  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    vouchers: nextVouchers,
    sessions: nextSessions,
    orders: [newOrder, ...state.orders],
    activities: nextActivities,
    orderSequence: state.orderSequence + 1,
  });

  return {
    ok: true,
    message: `Đã gửi đơn #${orderId} xuống bếp thành công!`,
    data: newOrder,
  };
}

/** Cancels an unpaid pending order and releases inventory hold & voucher hold. */
export function cancelOrder(
  ctx: ServiceContext,
  orderId: string,
): OperationResult<null> {
  const state = ctx.getState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy đơn hàng." };
  }
  if (target.paymentStatus !== "UNPAID") {
    return {
      ok: false,
      message: "Đơn đã thanh toán nên không thể hủy trực tiếp.",
    };
  }
  if (target.status !== "PENDING_KITCHEN") {
    return {
      ok: false,
      message: "Bếp đã nhận chế biến nên không thể hủy đơn này.",
    };
  }

  const bomMap = resolveBranchBomMap(
    ctx,
    target.lines,
    state.menuItems,
    target.branchId,
    state.ingredients,
    state.warehouses,
  );
  const nextIngredients = state.ingredients.map((ing): Ingredient => {
    const held = bomMap.get(ing.id) ?? 0;
    if (held <= 0) {
      return ing;
    }
    const nextHold = Math.max(0, Number((ing.hold - held).toFixed(3)));
    return { ...ing, hold: nextHold };
  });

  const nextVouchers = state.vouchers.map((v): Voucher => {
    if (target.voucherCode === null || v.code !== target.voucherCode) {
      return v;
    }
    return {
      ...v,
      heldCount: Math.max(0, v.heldCount - 1),
      releasedCount: v.releasedCount + 1,
    };
  });

  const nextOrders = state.orders.map((o): OrderRecord =>
    o.id === orderId ? { ...o, status: "CANCELLED" } : o,
  );
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Khách hàng",
    `Đã hủy đơn #${orderId} (Bàn ${target.tableNumber}) và hoàn nguyên liệu.`,
  );

  ctx.saveState({
    ...state,
    ingredients: nextIngredients,
    vouchers: nextVouchers,
    orders: nextOrders,
    activities: nextActivities,
  });
  return { ok: true, message: `Đã hủy đơn #${orderId}.` };
}

/** Advances a kitchen order along Kanban workflow and confirms BOM pick. */
export function advanceKitchenOrder(
  ctx: ServiceContext,
  orderId: string,
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy đơn bếp." };
  }

  if (target.status === "SERVED") {
    return deliverOrderLines(ctx, orderId);
  }
  if (target.status !== "PENDING_KITCHEN" && target.status !== "PREPARING") {
    return { ok: false, message: "Đơn đã ở trạng thái kết thúc." };
  }

  const updatedLines = target.lines.map((l) => ({ ...l, isReady: true }));
  const allDelivered = updatedLines.every((l) => Boolean(l.isDelivered));
  const nextStatus: OrderStatus = allDelivered ? "COMPLETED" : "SERVED";
  const actionMsg = `Bếp đã xuất món đơn #${orderId} ra bàn ${target.tableNumber}.`;
  const updated: OrderRecord = {
    ...target,
    lines: updatedLines,
    status: nextStatus,
    ingredientsPicked: true,
  };
  const nextOrders = state.orders.map((o) => (o.id === orderId ? updated : o));
  const nextActivities = ctx.prependActivity(
    state.activities,
    "Bếp",
    actionMsg,
  );

  ctx.saveState({
    ...state,
    orders: nextOrders,
    activities: nextActivities,
  });

  return { ok: true, message: actionMsg, data: updated };
}

/**
 * Marks a single dish line finished on a KDS ticket (one-way bump-to-clear) and
 * promotes the ticket to SERVED when every dish on the ticket is done.
 */
export function toggleOrderLineReady(
  ctx: ServiceContext,
  orderId: string,
  lineIndex: number,
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy phiếu bếp." };
  }
  if (
    target.status === "SERVED" ||
    target.status === "COMPLETED" ||
    target.status === "CANCELLED"
  ) {
    return {
      ok: false,
      message: "Đơn bếp này đã xuất xong hoặc đã hủy.",
    };
  }
  if (lineIndex < 0 || lineIndex >= target.lines.length) {
    return { ok: false, message: "Không tìm thấy món cần cập nhật." };
  }

  let bumped: OrderLine | undefined;
  const nextLines = target.lines.map((line, idx) => {
    if (idx !== lineIndex) {
      return line;
    }
    bumped = { ...line, isReady: true };
    return bumped;
  });
  if (!bumped) {
    return { ok: false, message: "Không tìm thấy món cần cập nhật." };
  }
  const allReady = nextLines.every((l) => l.isReady === true);
  const allDelivered = nextLines.every((l) => l.isDelivered === true);

  let nextStatus: OrderStatus = target.status;
  if (allReady) {
    nextStatus = allDelivered ? "COMPLETED" : "SERVED";
  } else if (target.status === "PENDING_KITCHEN") {
    nextStatus = "PREPARING";
  }

  const updated: OrderRecord = {
    ...target,
    lines: nextLines,
    status: nextStatus,
    ingredientsPicked: true,
  };
  const nextOrders = state.orders.map((o) => (o.id === orderId ? updated : o));

  const msg = allReady
    ? `Đã xong toàn bộ món Bàn ${target.tableNumber} — chuyển sang Chờ mang ra bàn!`
    : `Đã xong ${bumped.quantity}× ${bumped.name}` +
      ` — chuyển sang Chờ mang ra Bàn ${target.tableNumber}!`;

  const nextActivities = ctx.prependActivity(state.activities, "Bếp", msg);
  ctx.saveState({
    ...state,
    orders: nextOrders,
    activities: nextActivities,
  });

  return { ok: true, message: msg, data: updated };
}

/**
 * Marks one ready dish or all ready dishes on a KDS ticket as delivered to
 * table.
 */
export function deliverOrderLines(
  ctx: ServiceContext,
  orderId: string,
  lineIndex?: number,
): OperationResult<OrderRecord> {
  const state = ctx.getState();
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return { ok: false, message: "Không tìm thấy đơn cần giao món." };
  }
  if (target.status === "CANCELLED" || target.status === "COMPLETED") {
    return { ok: false, message: "Đơn đã hoàn tất hoặc đã hủy." };
  }

  const nextLines = target.lines.map((line, idx) => {
    if (lineIndex !== undefined) {
      return idx === lineIndex && line.isReady
        ? { ...line, isDelivered: true }
        : line;
    }
    return line.isReady && !line.isDelivered
      ? { ...line, isDelivered: true }
      : line;
  });

  const allDelivered = nextLines.every((l) => l.isDelivered === true);
  const nextStatus: OrderStatus = allDelivered ? "COMPLETED" : target.status;
  const msg = allDelivered
    ? `Đã giao đủ toàn bộ món cho Bàn ${target.tableNumber}.`
    : `Đã mang món lên Bàn ${target.tableNumber}.`;

  const updated: OrderRecord = {
    ...target,
    lines: nextLines,
    status: nextStatus,
  };
  const nextOrders = state.orders.map((o) => (o.id === orderId ? updated : o));
  const nextActivities = ctx.prependActivity(state.activities, "Phục vụ", msg);
  ctx.saveState({
    ...state,
    orders: nextOrders,
    activities: nextActivities,
  });
  return { ok: true, message: msg, data: updated };
}

/** Pays one single unpaid order and converts inventory/voucher holds. */
