import { useEffect, useRef, useState } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import {
  type SepayQrSession,
  createSepayQr,
  formatPaymentErrorMessage,
  pollSepayStatus,
} from "@/src/services/sepayApi";

/**
 * Hook managing real VietQR creation and webhook polling against
 * payment-service.
 */
export function usePosQrPayment(
  sessionId: string | null,
  amount: number,
  onConfirmed: () => void,
  voucherCode: string | null = null,
  onVoucherSynced?: () => void,
) {
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [qrSession, setQrSession] = useState<SepayQrSession | null>(null);
  const [isCreatingQr, setIsCreatingQr] = useState<boolean>(false);
  const [isConfirmingSePay, setIsConfirmingSePay] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const onConfirmedRef = useRef(onConfirmed);
  onConfirmedRef.current = onConfirmed;
  const onVoucherSyncedRef = useRef(onVoucherSynced);
  onVoucherSyncedRef.current = onVoucherSynced;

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
      if (voucherCode) {
        onVoucherSyncedRef.current?.();
      }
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
            onConfirmedRef.current();
          }
        });
      }, 3000);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      toast.error(
        formatPaymentErrorMessage(
          rawMsg,
          "Không tạo được mã VietQR. Vui lòng thử lại.",
        ),
      );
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
