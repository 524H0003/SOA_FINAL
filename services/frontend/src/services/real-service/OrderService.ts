/**
 * Real Restaurant Service - Order, KDS, Payment & Service Call Operations
 * aligned with Phase 4 `order-service` and Phase 5 `payment-service`.
 */

import { orderApi } from "../api/order";
import { paymentApi } from "../api/payment";
import { restaurantApi } from "../api/restaurant";
import type { OperationResult, OrderRecord, PlaceOrderParams } from "./types";
import { convertApiOrder, toNum } from "./utils";

/** Generates a deterministic-length idempotency key for checkout & payments. */
function makeIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

/** Order placement, KDS progression, payment settlement, and service calls. */
export class OrderService {
  /**
   * Submits a hotpot order round, locks quote, and optionally starts online
   * pay.
   */
  public async placeOrder(
    params: PlaceOrderParams,
  ): Promise<OperationResult<OrderRecord>> {
    if (params.items.length === 0) {
      return { ok: false, message: "Giỏ món đang trống." };
    }
    let branchId = params.branchId ?? "";
    let sessionId = params.sessionId ?? "";
    let qrToken = params.qrToken;

    if (!sessionId || !branchId) {
      const sessRes = await restaurantApi.listTableSessions({
        table_id: params.tableId,
        status: "OPEN",
      });
      const openSess = sessRes.ok ? sessRes.data[0] : undefined;
      if (openSess) {
        sessionId = sessionId || openSess.id;
        branchId = branchId || openSess.branch_id;
        qrToken = qrToken ?? openSess.qr_token;
      }
    }

    let orderId: string | undefined;
    let lastOrder = null;
    for (let idx = 0; idx < params.items.length; idx += 1) {
      const item = params.items.at(idx);
      if (!item) {
        continue;
      }
      const addRes = await orderApi.addOrderItem(
        {
          order_id: orderId,
          branch_id: branchId || undefined,
          table_id: params.tableId,
          session_id: sessionId || undefined,
          menu_item_id: item.menuItemId,
          quantity: item.quantity,
          modifier_name:
            !item.modifierId ||
            item.modifierId === "DEF" ||
            item.modifierName === "Tiêu chuẩn"
              ? undefined
              : item.modifierName,
          item_note: item.note || undefined,
          new_round: idx === 0,
        },
        qrToken,
      );
      if (!addRes.ok) {
        return { ok: false, message: addRes.error.message };
      }
      orderId = addRes.data.id;
      lastOrder = addRes.data;
    }

    if (!orderId || !lastOrder) {
      return { ok: false, message: "Không thể khởi tạo đơn gọi món." };
    }

    const quoteRes = await orderApi.finalizeQuote(
      { order_id: orderId, voucher_code: params.voucherCode },
      makeIdempotencyKey("quote"),
      qrToken,
    );
    if (!quoteRes.ok) {
      return { ok: false, message: quoteRes.error.message };
    }

    let record = convertApiOrder(quoteRes.data);
    if (params.payOnlineNow) {
      const payRes = await paymentApi.createAttempt(
        {
          order_id: orderId,
          method: "ONLINE_SEPAY",
          tip_amount: params.tipAmount ?? 0,
        },
        makeIdempotencyKey("pay"),
      );
      if (payRes.ok) {
        record = {
          ...record,
          tipAmount: toNum(payRes.data.tip_amount),
          qrUrl: payRes.data.qr_url ?? null,
          paymentReference: payRes.data.reference_code,
        };
      }
    }

    return {
      ok: true,
      message: "Đã gửi đơn tới Bếp.",
      data: record,
    };
  }

  /** Cancels an unpaid order and releases BOM and voucher holds (UC-016). */
  public async cancelOrder(orderId: string): Promise<OperationResult<null>> {
    const res = await orderApi.cancelOrder(orderId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã hủy đơn và giải phóng nguyên liệu giữ chỗ.",
      data: null,
    };
  }

  /** Advances a KDS order ticket to SERVED or COMPLETED (UC-018). */
  public async advanceKitchenOrder(
    orderId: string,
  ): Promise<OperationResult<OrderRecord>> {
    const existing = await orderApi.getOrder(orderId);
    if (!existing.ok) {
      return { ok: false, message: existing.error.message };
    }
    const isServed = existing.data.status.toUpperCase() === "SERVED";
    const res = isServed
      ? await orderApi.completeOrder(orderId)
      : await orderApi.serveOrder(orderId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: isServed
        ? "Đã xác nhận hoàn tất giao món tại bàn."
        : "Bếp đã xuất món thành công.",
      data: convertApiOrder(res.data),
    };
  }

  /** Toggles individual dish ready state inside a KDS ticket (UC-018). */
  public async toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): Promise<OperationResult<OrderRecord>> {
    const existing = await orderApi.getOrder(orderId);
    if (!existing.ok) {
      return { ok: false, message: existing.error.message };
    }
    const currentReady = existing.data.items.at(lineIndex)?.is_ready ?? false;
    const res = await orderApi.markLineReady(orderId, lineIndex, !currentReady);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: !currentReady
        ? "Đã đánh dấu món hoàn tất."
        : "Đã chuyển món về trạng thái đang làm.",
      data: convertApiOrder(res.data),
    };
  }

  /**
   * Marks one ready dish (or all ready dishes) delivered to the table without
   * dropping uncooked items from KDS (UC-018).
   */
  public async deliverOrderLines(
    orderId: string,
    lineIndex?: number,
  ): Promise<OperationResult<OrderRecord>> {
    const res = await orderApi.deliverLines(orderId, lineIndex);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    const allDone = res.data.status.toUpperCase() === "COMPLETED";
    return {
      ok: true,
      message: allDone
        ? "Đã đem hết món ra bàn và hoàn tất đơn."
        : "Đã đem món ra bàn (các món còn lại vẫn đang chế biến).",
      data: convertApiOrder(res.data),
    };
  }

  /** Pays for a single order via SePay VietQR or counter cash (UC-029/031). */
  public async paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    tipAmount: number = 0,
  ): Promise<OperationResult<OrderRecord>> {
    const apiMethod = method === "PAID_CASH" ? "CASH" : "ONLINE_SEPAY";
    const attemptRes = await paymentApi.createAttempt(
      { order_id: orderId, method: apiMethod, tip_amount: tipAmount },
      makeIdempotencyKey("pay-single"),
    );
    if (!attemptRes.ok) {
      return { ok: false, message: attemptRes.error.message };
    }

    let receiptNo: string | null = null;
    if (method === "PAID_CASH") {
      const cashRes = await paymentApi.confirmCashPayment({
        attempt_id: attemptRes.data.id,
        cash_received: toNum(attemptRes.data.amount),
      });
      if (!cashRes.ok) {
        return { ok: false, message: cashRes.error.message };
      }
      receiptNo = cashRes.data.receipt_no ?? null;
    }

    const ordRes = await orderApi.getOrder(orderId);
    if (!ordRes.ok) {
      return { ok: false, message: ordRes.error.message };
    }
    const record: OrderRecord = {
      ...convertApiOrder(ordRes.data),
      paymentStatus:
        method === "PAID_CASH"
          ? "PAID_CASH"
          : ordRes.data.payment_succeeded
            ? "PAID_ONLINE"
            : "UNPAID",
      receiptId:
        method === "PAID_CASH"
          ? receiptNo
          : ordRes.data.payment_succeeded
            ? `RCP-${attemptRes.data.reference_code}`
            : null,
      tipAmount: toNum(attemptRes.data.tip_amount),
      qrUrl: attemptRes.data.qr_url ?? null,
      paymentReference: attemptRes.data.reference_code,
    };
    return {
      ok: true,
      message:
        method === "PAID_CASH"
          ? `Đã thu tiền mặt thành công (${record.receiptId}).`
          : `Đã tạo mã VietQR thanh toán (${attemptRes.data.reference_code}).`,
      data: record,
    };
  }

  /** Pays consolidated unpaid rounds for a table session (UC-045). */
  public async paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
    cashReceived?: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.settleSessionInternal(
      sessionId,
      method,
      voucherCode,
      tipAmount,
      false,
      cashReceived,
    );
  }

  /** Settles all unpaid rounds and requests session auto-close (UC-045). */
  public async settleAndCloseSession(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
    cashReceived?: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.settleSessionInternal(
      sessionId,
      method,
      voucherCode,
      tipAmount,
      true,
      cashReceived,
    );
  }

  /** Shared UC-045 consolidated table session settlement handler. */
  private async settleSessionInternal(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null,
    tipAmount: number,
    closeSession: boolean,
    cashReceived?: number,
  ): Promise<OperationResult<OrderRecord>> {
    const cleanVoucher = voucherCode?.trim() || null;
    const ordersRes = await orderApi.listOrders({ session_id: sessionId });
    if (ordersRes.ok) {
      let voucherApplied = false;
      for (const target of ordersRes.data) {
        if (target.payment_succeeded || target.items.length === 0) {
          continue;
        }
        if (target.status === "PENDING") {
          const applyCode = !voucherApplied ? cleanVoucher : null;
          const quoteRes = await orderApi.finalizeQuote(
            { order_id: target.id, voucher_code: applyCode },
            makeIdempotencyKey("quote-order"),
          );
          if (!quoteRes.ok) {
            return { ok: false, message: quoteRes.error.message };
          }
          if (applyCode) {
            voucherApplied = true;
          }
        } else if (
          cleanVoucher &&
          !voucherApplied &&
          (target.status === "INVENTORY_RESERVED" ||
            target.status === "CONFIRMED" ||
            target.status === "SERVED" ||
            target.status === "COMPLETED")
        ) {
          if (target.active_quote?.voucher_code !== cleanVoucher) {
            const requoteRes = await orderApi.requoteOrder(
              target.id,
              {
                items: target.items.map((item) => ({
                  menu_item_id: item.menu_item_id,
                  quantity: item.quantity,
                  modifier_name: item.modifier_name ?? undefined,
                  item_note: item.item_note ?? undefined,
                })),
                voucher_code: cleanVoucher,
                expected_quote_version: target.quote_version,
              },
              makeIdempotencyKey("requote-voucher"),
            );
            if (!requoteRes.ok) {
              return { ok: false, message: requoteRes.error.message };
            }
          }
          voucherApplied = true;
        }
      }
    }
    const apiMethod = method === "PAID_CASH" ? "CASH" : "ONLINE_SEPAY";
    const settleRes = await paymentApi.createSessionSettlement(
      {
        session_id: sessionId,
        method: apiMethod,
        tip_amount: tipAmount,
        close_session: closeSession,
      },
      makeIdempotencyKey("settle"),
    );
    if (!settleRes.ok) {
      return { ok: false, message: settleRes.error.message };
    }

    const settlement = settleRes.data;
    let receiptNo: string | null = null;
    let warningMsg = "";
    if (method === "PAID_CASH") {
      const payableNum = toNum(settlement.payable_total);
      const tendered =
        typeof cashReceived === "number" && cashReceived >= payableNum
          ? cashReceived
          : payableNum;
      const cashRes = await paymentApi.confirmCashPayment({
        attempt_id: settlement.attempt.id,
        cash_received: tendered,
      });
      if (!cashRes.ok) {
        return { ok: false, message: cashRes.error.message };
      }
      receiptNo = cashRes.data.receipt_no ?? null;
      if (cashRes.data.warning) {
        warningMsg = " (Bàn giữ mở do bếp còn món chưa ra hết)";
      }
    }

    const primaryOrderId = settlement.order_ids[0];
    let orderRes = primaryOrderId
      ? await orderApi.getOrder(primaryOrderId)
      : null;
    if (primaryOrderId && method === "PAID_CASH") {
      for (let attempt = 0; attempt < 24; attempt += 1) {
        if (orderRes && orderRes.ok && orderRes.data.payment_succeeded) {
          break;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 300));
        orderRes = await orderApi.getOrder(primaryOrderId);
      }
    }
    const baseRecord: OrderRecord =
      orderRes && orderRes.ok
        ? convertApiOrder(orderRes.data)
        : {
            id: primaryOrderId ?? settlement.id,
            branchId: settlement.branch_id,
            tableId: "",
            tableNumber: "",
            sessionId: settlement.session_id,
            roundNumber: settlement.order_ids.length,
            lines: [],
            subtotal: toNum(settlement.food_total),
            voucherCode: null,
            discountAmount: 0,
            finalTotal: toNum(settlement.food_total),
            status: "COMPLETED",
            paymentStatus: method,
            ingredientsPicked: true,
            receiptId: receiptNo ?? `RCP-${settlement.attempt.reference_code}`,
            createdAt: settlement.attempt.created_at,
          };

    const enriched: OrderRecord = {
      ...baseRecord,
      paymentStatus:
        method === "PAID_CASH"
          ? "PAID_CASH"
          : settlement.attempt.status.toUpperCase() === "SUCCEEDED" ||
              baseRecord.paymentStatus === "PAID_ONLINE"
            ? "PAID_ONLINE"
            : "UNPAID",
      receiptId:
        method === "PAID_CASH"
          ? receiptNo
          : settlement.attempt.status.toUpperCase() === "SUCCEEDED" ||
              baseRecord.paymentStatus === "PAID_ONLINE"
            ? `RCP-${settlement.attempt.reference_code}`
            : null,
      tipAmount: toNum(settlement.tip_amount),
      qrUrl: settlement.attempt.qr_url ?? null,
      paymentReference: settlement.attempt.reference_code,
    };

    const baseMsg = closeSession
      ? "Đã quyết toán và yêu cầu đóng phiên bàn."
      : method === "PAID_CASH"
        ? "Đã thu tiền mặt cho toàn bộ phiên bàn."
        : `Đã tạo mã VietQR quyết toán (${settlement.attempt.reference_code}).`;
    return { ok: true, message: `${baseMsg}${warningMsg}`, data: enriched };
  }

  /** Creates a customer table service call (UC-044). */
  public async createServiceCall(
    _branchId: string,
    _tableNumber: string,
    requestType: string,
  ): Promise<OperationResult<null>> {
    const qrToken =
      typeof window !== "undefined"
        ? (window.sessionStorage.getItem("soa_hotpot_qr_token_v1") ??
          window.localStorage.getItem("soa_hotpot_qr_token_v1") ??
          window.sessionStorage.getItem("activeQrToken") ??
          window.localStorage.getItem("activeQrToken") ??
          "")
        : "";
    if (!qrToken) {
      return {
        ok: false,
        message: "Vui lòng quét mã QR tại bàn trước khi gọi nhân viên.",
      };
    }
    const res = await restaurantApi.createServiceCall({
      qr_token: qrToken,
      request_type: requestType,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã gửi yêu cầu "${requestType}" tới nhân viên phục vụ.`,
      data: null,
    };
  }

  /** Marks a customer service call resolved (UC-044). */
  public async resolveServiceCall(callId: string): Promise<void> {
    await restaurantApi.resolveServiceCall(callId);
  }
}
