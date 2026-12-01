import { useMemo } from "react";

import {
  buildPosReceiptSummary,
  type PosReceiptSummary,
} from "@/components/pos/PosModalsGroup";
import type { Branch, OrderRecord } from "@/src/types/restaurant";

/** Memoizes the consolidated receipt summary for the active POS session. */
export function usePosReceiptSummary(
  sessionId: string | null,
  orders: readonly OrderRecord[],
  branches: readonly Branch[],
  fallbackBranchName: string,
): PosReceiptSummary {
  return useMemo(
    () =>
      buildPosReceiptSummary(sessionId, orders, branches, fallbackBranchName),
    [sessionId, orders, branches, fallbackBranchName],
  );
}
