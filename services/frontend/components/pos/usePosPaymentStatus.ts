import { useEffect, useMemo } from "react";

import type { OrderRecord } from "@/src/types/restaurant";

/**
 * Refreshes POS state while a QR attempt is pending and returns confirmed
 * payment.
 */
export function usePosPaymentStatus(
  qrUrl: string,
  sessionId: string | null,
  allOrders: readonly OrderRecord[],
  refreshState: () => void,
): OrderRecord | null {
  useEffect(() => {
    if (!qrUrl) {
      return;
    }
    const timer = window.setInterval(refreshState, 5000);
    return () => window.clearInterval(timer);
  }, [qrUrl, refreshState]);

  return useMemo(() => {
    if (!qrUrl || !sessionId) {
      return null;
    }
    const orders = allOrders.filter(
      (order) => order.sessionId === sessionId && order.status !== "CANCELLED",
    );
    if (
      orders.length === 0 ||
      orders.some((order) => order.paymentStatus === "UNPAID")
    ) {
      return null;
    }
    return orders.at(-1) ?? null;
  }, [qrUrl, sessionId, allOrders]);
}
