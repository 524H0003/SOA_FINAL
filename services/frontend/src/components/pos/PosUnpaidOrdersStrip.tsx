import { XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InlineRow, MutedText, Stack } from "@/src/components/layout/LayoutPrimitives";
import { type OrderRecord } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Compact list of unpaid submitted order rounds with a cancel action (TC-016). */
export function PosUnpaidOrdersStrip({
  unpaidOrders,
  canCancel,
  onCancelOrder,
}: {
  /** Unpaid non-cancelled orders in the current table session. */
  readonly unpaidOrders: readonly OrderRecord[];
  /** Whether the current operator can cancel unpaid orders. */
  readonly canCancel: boolean;
  /** Callback invoked when the operator clicks cancel on a round. */
  readonly onCancelOrder: (orderId: string) => void;
}): React.JSX.Element | null {
  const cancellableOrders = unpaidOrders.filter(
    (ord) =>
      ord.status === "AWAITING_CONFIRMATION" &&
      !ord.lines.some((line) => line.isReady || line.isDelivered),
  );
  if (!canCancel || cancellableOrders.length === 0) {
    return null;
  }

  return (
    <Stack gap="xs">
      <MutedText>
        Đơn đã gửi chưa chế biến ({cancellableOrders.length})
      </MutedText>
      {cancellableOrders.map((ord) => (
        <InlineRow key={ord.id} justify="between">
          <InlineRow gap="xs">
            <Badge variant="outline">Lượt {ord.roundNumber}</Badge>
            <span className="text-xs font-medium">
              {formatVnd(ord.finalTotal)}
            </span>
          </InlineRow>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive h-7 px-2 text-xs"
            onClick={() => onCancelOrder(ord.id)}
          >
            <XCircle className="mr-1 size-3.5" />
            Hủy đơn
          </Button>
        </InlineRow>
      ))}
    </Stack>
  );
}
