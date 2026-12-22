import { orderApi } from "./api/order";

/** Result returned when creating a real VietQR payment on payment-service. */
export interface SepayQrSession {
  /** Payment UUID in payment-service. */
  readonly paymentId: string;
  /** Transfer reference code e.g. SEPAY1A2B3C4D5E. */
  readonly referenceCode: string;
  /** Ready-to-scan VietQR image URL. */
  readonly qrUrl: string;
  /** Bank account number configured on backend. */
  readonly accountNumber: string;
}

/** Builds auth/session headers for payment-service requests. */
function buildPaymentHeaders(idempotencyKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("accessToken");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const qrToken =
      window.sessionStorage.getItem("soa_hotpot_qr_token_v1") ??
      window.localStorage.getItem("soa_hotpot_qr_token_v1") ??
      window.sessionStorage.getItem("activeQrToken") ??
      window.localStorage.getItem("activeQrToken");
    if (qrToken) {
      headers["X-Session-Token"] = qrToken;
    }
  }
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  return headers;
}

/** Creates a pending bank transfer payment and returns real VietQR URL. */
export async function createSepayQr(
  sessionId: string,
  _amount: number,
  tipAmount = 0,
  voucherCode: string | null = null,
): Promise<SepayQrSession> {
  void _amount;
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
          `quote-qr-${target.id}-${Date.now()}`,
        );
        if (!quoteRes.ok) {
          throw new Error(quoteRes.error.message);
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
            `requote-qr-${target.id}-${Date.now()}`,
          );
          if (!requoteRes.ok) {
            const isBlocking =
              requoteRes.error.status === 409 ||
              requoteRes.error.message.toLowerCase().includes("blocking");
            if (!isBlocking) {
              throw new Error(requoteRes.error.message);
            }
          }
        }
        voucherApplied = true;
      }
    }
  }
  const settleRes = await fetch("/api/v1/payments/session-settlement", {
    method: "POST",
    credentials: "include",
    headers: buildPaymentHeaders(`settle-${sessionId}-${Date.now()}`),
    body: JSON.stringify({
      session_id: sessionId,
      tip_amount: String(tipAmount),
      close_session: false,
    }),
  });
  if (!settleRes.ok) {
    const errText = await settleRes.text();
    throw new Error(errText || `HTTP ${settleRes.status}`);
  }
  const settleRaw: unknown = await settleRes.json();
  const settleRec =
    typeof settleRaw === "object" && settleRaw !== null
      ? Object.fromEntries(Object.entries(settleRaw))
      : {};
  const attemptObj =
    typeof settleRec.attempt === "object" && settleRec.attempt !== null
      ? Object.fromEntries(Object.entries(settleRec.attempt))
      : {};
  const attemptId = typeof attemptObj.id === "string" ? attemptObj.id : "";
  if (!attemptId) {
    throw new Error("Không khởi tạo được phiên thanh toán cho bàn.");
  }

  const response = await fetch("/api/v1/payments/online", {
    method: "POST",
    credentials: "include",
    headers: buildPaymentHeaders(`online-${attemptId}`),
    body: JSON.stringify({ attempt_id: attemptId, provider: "sepay" }),
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `HTTP ${response.status}`);
  }
  const raw: unknown = await response.json();
  if (typeof raw !== "object" || raw === null) {
    throw new Error("Phản hồi từ dịch vụ thanh toán không hợp lệ.");
  }
  const rec = Object.fromEntries(Object.entries(raw));
  const paymentId =
    typeof rec.attempt_id === "string"
      ? rec.attempt_id
      : typeof rec.payment_id === "string"
        ? rec.payment_id
        : "";
  const referenceCode =
    typeof rec.reference_code === "string" ? rec.reference_code : "";
  const qrUrl = typeof rec.qr_url === "string" ? rec.qr_url : "";
  const accountNumber =
    typeof rec.account_number === "string" ? rec.account_number : "";
  if (!paymentId || !qrUrl) {
    throw new Error("Thiếu thông tin mã QR từ dịch vụ thanh toán.");
  }
  return { paymentId, referenceCode, qrUrl, accountNumber };
}

/** Polls payment-service for current status of a QR payment attempt. */
export async function pollSepayStatus(paymentId: string): Promise<string> {
  const response = await fetch("/api/v1/payments/transactions", {
    credentials: "include",
    headers: buildPaymentHeaders(),
  });
  if (!response.ok) {
    return "pending";
  }
  const raw: unknown = await response.json();
  if (!Array.isArray(raw)) {
    return "pending";
  }
  for (const item of raw) {
    if (typeof item === "object" && item !== null) {
      const rec = Object.fromEntries(Object.entries(item));
      if (rec.id === paymentId && rec.status === "SUCCEEDED") {
        return "completed";
      }
    }
  }
  return "pending";
}

/** Formats raw payment API error text/JSON into user-friendly Vietnamese. */
export function formatPaymentErrorMessage(
  raw: string,
  fallback: string,
): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return fallback;
  }
  let code = "";
  let message = trimmed;
  if (trimmed.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === "object" && parsed !== null) {
        const rec = Object.fromEntries(Object.entries(parsed));
        const nested =
          typeof rec.error === "object" && rec.error !== null
            ? Object.fromEntries(Object.entries(rec.error))
            : typeof rec.detail === "object" && rec.detail !== null
              ? Object.fromEntries(Object.entries(rec.detail))
              : rec;
        if (typeof nested.code === "string") {
          code = nested.code;
        }
        if (typeof nested.message === "string") {
          message = nested.message;
        }
      }
    } catch {
      return fallback;
    }
  }
  const combined = `${code} ${message}`;
  if (combined.includes("NO_UNPAID_QUOTED_ORDERS")) {
    return "Bàn chưa có đơn hợp lệ cần thanh toán.";
  }
  if (
    combined.includes("SETTLEMENT_ALREADY_IN_PROGRESS") ||
    combined.includes("ORDER_PAYMENT_IN_PROGRESS")
  ) {
    return "Bàn đang có giao dịch thanh toán đang xử lý.";
  }
  if (combined.includes("UPSTREAM_ERROR")) {
    return "Dịch vụ thanh toán tạm thời gián đoạn, vui lòng thử lại.";
  }
  return message.startsWith("{") ? fallback : message;
}
