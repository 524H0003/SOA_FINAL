import { useEffect, useRef, useState } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import {
  type SepayQrSession,
  createSepayQr,
  pollSepayStatus,
} from "@/src/services/sepayApi";

/** Hook managing real VietQR creation and webhook polling against payment-service. */
export function usePosQrPayment(
  sessionId: string | null,
  amount: number,
  onConfirmed: () => void,
  voucherCode: string | null = null,
) {
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [qrSession, setQrSession] = useState<SepayQrSession | null>(null);
  const [isCreatingQr, setIsCreatingQr] = useState<boolean>(false);
  const [isConfirmingSePay, setIsConfirmingSePay] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const onConfirmedRef = useRef(onConfirmed);
  onConfirmedRef.current = onConfirmed;

  /** Cancels any active payment polling timer and resets QR state. */
  function cancelSePaySimulation(): void {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsConfirmingSePay(false);
    setQrSession(null);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  /** Creates a real VietQR payment on payment-service and starts polling. */
  async function handleOpenQrPayment(): Promise<void> {
    if (isCreatingQr || !sessionId || amount <= 0) {
      return;
    }
    setIsCreatingQr(true);
    try {
      const created = await createSepayQr(sessionId, amount, 0, voucherCode);
      if (!created.accountNumber) {
        toast.error(
          "Chưa cấu hình SEPAY_ACCOUNT_NUMBER trong services/payment-service/.env",
        );
        return;
      }
      setQrSession(created);
      setQrOpen(true);
      timerRef.current = window.setInterval(() => {
        void pollSepayStatus(created.paymentId).then((st) => {
          if (st === "completed") {
            if (timerRef.current !== null) {
              window.clearInterval(timerRef.current);
              timerRef.current = null;
            }
            setIsConfirmingSePay(true);
            window.setTimeout(() => {
              onConfirmedRef.current();
            }, 900);
          }
        });
      }, 1000);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      let friendlyMsg = "Không tạo được mã VietQR. Vui lòng thử lại.";
      if (rawMsg.includes("NO_UNPAID_QUOTED_ORDERS")) {
        friendlyMsg = "Bàn chưa có đơn hợp lệ cần thanh toán.";
      } else if (rawMsg.includes("ORDER_PAYMENT_IN_PROGRESS")) {
        friendlyMsg = "Bàn đang có giao dịch thanh toán đang xử lý.";
      } else if (rawMsg.includes("UPSTREAM_ERROR")) {
        friendlyMsg = "Dịch vụ thanh toán tạm thời gián đoạn, vui lòng thử lại.";
      } else if (rawMsg && !rawMsg.startsWith("{")) {
        friendlyMsg = rawMsg;
      }
      toast.error(friendlyMsg);
    } finally {
      setIsCreatingQr(false);
    }
  }

  return {
    qrOpen,
    setQrOpen,
    qrSession,
    isCreatingQr,
    isConfirmingSePay,
    cancelSePaySimulation,
    handleOpenQrPayment,
  };
}
