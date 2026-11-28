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

/** Creates a pending bank transfer payment and returns real VietQR URL. */
export async function createSepayQr(
  orderId: string,
  amount: number,
): Promise<SepayQrSession> {
  const response = await fetch("/api/v1/payments/sepay/qr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: orderId, amount: String(amount) }),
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
  const paymentId = typeof rec.payment_id === "string" ? rec.payment_id : "";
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

/** Polls payment-service for current status of a QR payment. */
export async function pollSepayStatus(paymentId: string): Promise<string> {
  const response = await fetch(`/api/v1/payments/sepay/${paymentId}/status`);
  if (!response.ok) {
    return "pending";
  }
  const raw: unknown = await response.json();
  if (typeof raw !== "object" || raw === null) {
    return "pending";
  }
  const rec = Object.fromEntries(Object.entries(raw));
  return typeof rec.status === "string" ? rec.status : "pending";
}
