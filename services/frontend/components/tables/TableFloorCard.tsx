import {
  CreditCard,
  DoorClosed,
  DoorOpen,
  Pencil,
  QrCode,
  Trash2,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
  TableCardBox,
  TableSessionDetailBox,
  TableStatusBadge,
} from "@/components/layout/LayoutPrimitives";
import type { DiningTable, TableStatus } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Returns operational subtitle matching each floor table status. */
function getFloorStatusHint(status: TableStatus): string {
  switch (status) {
    case "OCCUPIED":
      return "Khách đang dùng bữa";
    case "RESERVED":
      return "Khách đã đặt bàn trước";
    case "OUT_OF_SERVICE":
      return "Đang tạm ngưng bảo trì";
    case "AVAILABLE":
      return "Sẵn sàng đón khách";
  }
}

/** Props for TableFloorCard. */
export interface TableFloorCardProps {
  /** Dining table entity. */
  readonly table: DiningTable;
  /** True when rendered in IT Admin configuration mode. */
  readonly isAdmin: boolean;
  /** Formatted elapsed dining duration. */
  readonly elapsedLabel?: string;
  /** Number of active rounds in current session. */
  readonly roundCount: number;
  /** Consolidated session bill total in VND. */
  readonly sessionTotal: number;
  /** Count of unpaid rounds. */
  readonly unpaidCount: number;
  /** True when kitchen still has cooking rounds. */
  readonly hasCooking: boolean;
  /** Opens edit modal for this table. */
  readonly onEditTable: (table: DiningTable) => void;
  /** Opens QR modal for this table. */
  readonly onOpenQr: (table: DiningTable) => void;
  /** Deletes available table. */
  readonly onDeleteTable: (table: DiningTable) => void;
  /** Navigates to POS for this table. */
  readonly onGoToPos: (tableId: string) => void;
  /** Opens a new dining session. */
  readonly onOpenSession: (tableId: string) => void;
  /** Closes active dining session. */
  readonly onCloseSession: (tableId: string) => void;
  /** Cancels a table reservation. */
  readonly onCancelReservation: (tableId: string) => void;
}

/** Individual dining table card rendered inside TablesPage floor grid. */
export function TableFloorCard({
  table: tbl,
  isAdmin,
  elapsedLabel,
  roundCount,
  sessionTotal,
  unpaidCount,
  hasCooking,
  onEditTable,
  onOpenQr,
  onDeleteTable,
  onGoToPos,
  onOpenSession,
  onCloseSession,
  onCancelReservation,
}: TableFloorCardProps): React.JSX.Element {
  const paymentLabel = roundCount > 0 ? "Đang dùng bữa" : "Chưa gọi món";

  return (
    <TableCardBox isOccupied={!isAdmin && tbl.status === "OCCUPIED"}>
      <CardHeader>
        <InlineRow justify="between">
          <CardTitle>
            Bàn {tbl.tableNumber} · {tbl.areaName}
          </CardTitle>
          {isAdmin ? (
            <Badge variant="outline">{tbl.areaName}</Badge>
          ) : (
            <TableStatusBadge status={tbl.status} />
          )}
        </InlineRow>
        <CardDescription>
          {isAdmin
            ? `Sức chứa tiêu chuẩn: ${tbl.capacity} khách`
            : `Sức chứa: ${tbl.capacity} khách · ${getFloorStatusHint(tbl.status)}`}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isAdmin ? (
          <SurfaceBox>
            <Stack gap="xs">
              <InlineRow justify="between">
                <MutedText>Mã định danh bàn</MutedText>
                <strong>{tbl.id}</strong>
              </InlineRow>
              <InlineRow justify="between">
                <MutedText>Khu vực bố trí</MutedText>
                <span>{tbl.areaName}</span>
              </InlineRow>
            </Stack>
          </SurfaceBox>
        ) : (
          <TableSessionDetailBox
            status={tbl.status}
            elapsedLabel={elapsedLabel}
            paymentLabel={paymentLabel}
            isPaidComplete={false}
            roundCount={roundCount}
            subtotalVnd={formatVnd(sessionTotal)}
          />
        )}
      </CardContent>

      <CardFooter>
        <InlineRow justify="between">
          {isAdmin ? (
            <>
              <InlineRow gap="xs">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEditTable(tbl)}
                >
                  <Pencil />
                  Sửa bàn
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenQr(tbl)}
                >
                  <QrCode />
                  QR bàn
                </Button>
              </InlineRow>
              <Button
                variant="ghost"
                size="sm"
                disabled={tbl.status !== "AVAILABLE"}
                onClick={() => onDeleteTable(tbl)}
              >
                <Trash2 />
                Xóa
              </Button>
            </>
          ) : tbl.status === "OCCUPIED" ? (
            unpaidCount > 0 ? (
              <>
                <Button size="sm" onClick={() => onGoToPos(tbl.id)}>
                  <CreditCard />
                  Vào POS thu tiền
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenQr(tbl)}
                >
                  <QrCode />
                  QR bàn
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  disabled={hasCooking}
                  onClick={() => onCloseSession(tbl.id)}
                >
                  <DoorClosed />
                  {hasCooking ? "Bếp đang làm" : "Trả bàn trống"}
                </Button>
                <InlineRow gap="xs">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onGoToPos(tbl.id)}
                  >
                    <CreditCard />
                    POS
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenQr(tbl)}
                  >
                    <QrCode />
                    QR bàn
                  </Button>
                </InlineRow>
              </>
            )
          ) : tbl.status === "RESERVED" ? (
            <>
              <Button size="sm" onClick={() => onOpenSession(tbl.id)}>
                <DoorOpen />
                Khách đã đến
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCancelReservation(tbl.id)}
              >
                <XCircle />
                Hủy giữ chỗ
              </Button>
            </>
          ) : tbl.status === "AVAILABLE" ? (
            <Button size="sm" onClick={() => onOpenSession(tbl.id)}>
              <DoorOpen />
              Mở bàn đón khách
            </Button>
          ) : (
            <MutedText>Bàn đang tạm ngưng phục vụ</MutedText>
          )}
        </InlineRow>
      </CardFooter>
    </TableCardBox>
  );
}
