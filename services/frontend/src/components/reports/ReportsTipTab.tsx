import { CalendarRange } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabsContent } from "@/components/ui/tabs";
import {
  DatePickerField,
  EmptyState,
  LargeTableBox,
} from "@/src/components/layout/LayoutPrimitives";
import type { OrderRecord } from "@/src/types/restaurant";
import { formatTimeShort, formatVnd } from "@/src/utils/formatters";

import { toLocalYmd } from "./reportMatrixHelpers";

/** Props accepted by ReportsTipTab. */
export interface ReportsTipTabProps {
  /** Active branch identifier. */
  readonly activeBranchId: string;
  /** Paid & historical orders to extract recorded tip totals from. */
  readonly orders: readonly OrderRecord[];
}

/** Formats `YYYY-MM-DD` string into `DD/MM/YYYY`. */
function formatDisplayYmd(ymd: string): string {
  return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;
}

/** Formats ISO timestamp into concise local `DD/MM/YYYY · HH:mm` string. */
function formatPaidDateTime(iso: string): string {
  const local = toLocalYmd(new Date(iso));
  return `${formatDisplayYmd(local)} · ${formatTimeShort(iso)}`;
}

/** Active date filter preset mode for Tip Pool tab. */
type TipRangeMode = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";

/**
 * Transparent staff Tip Pool ledger card separated from food revenue,
 * supporting Today / This Week / This Month presets and a Custom Date modal.
 */
export function ReportsTipTab({
  activeBranchId,
  orders,
}: ReportsTipTabProps): React.JSX.Element {
  const now = new Date();
  const todayYmd = toLocalYmd(now);
  const firstOfMonth = toLocalYmd(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const lastOfMonth = toLocalYmd(
    new Date(now.getFullYear(), now.getMonth() + 1, 0),
  );

  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  const mondayYmd = toLocalYmd(monday);

  const [rangeMode, setRangeMode] = useState<TipRangeMode>("MONTH");
  const [fromDate, setFromDate] = useState<string>(firstOfMonth);
  const [toDate, setToDate] = useState<string>(lastOfMonth);
  const [customOpen, setCustomOpen] = useState<boolean>(false);
  const [draftFrom, setDraftFrom] = useState<string>(firstOfMonth);
  const [draftTo, setDraftTo] = useState<string>(lastOfMonth);

  const invalidDraftRange = draftFrom > draftTo;

  const tipRows = useMemo(() => {
    if (fromDate > toDate) {
      return [];
    }
    return orders
      .filter((o) => {
        if (
          o.branchId !== activeBranchId ||
          o.status === "CANCELLED" ||
          o.paymentStatus === "UNPAID" ||
          (o.tipAmount ?? 0) <= 0
        ) {
          return false;
        }
        const paidYmd = toLocalYmd(new Date(o.paidAt ?? o.createdAt));
        return paidYmd >= fromDate && paidYmd <= toDate;
      })
      .sort((a, b) =>
        (b.paidAt ?? b.createdAt).localeCompare(a.paidAt ?? a.createdAt),
      );
  }, [orders, activeBranchId, fromDate, toDate]);

  const totalTip = tipRows.reduce((s, o) => s + (o.tipAmount ?? 0), 0);

  /** Opens custom date range dialog prefilled with currently applied bounds. */
  function handleOpenCustomRange(): void {
    setDraftFrom(fromDate);
    setDraftTo(toDate);
    setCustomOpen(true);
  }

  /** Applies drafted custom date range and closes modal. */
  function handleConfirmCustomRange(): void {
    if (invalidDraftRange) {
      return;
    }
    setFromDate(draftFrom);
    setToDate(draftTo);
    setRangeMode("CUSTOM");
    setCustomOpen(false);
  }

  return (
    <TabsContent value="tips">
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <CardTitle>Quỹ tiền Tip nhân viên phục vụ</CardTitle>
              <span className="text-muted-foreground text-xs">
                {formatDisplayYmd(fromDate)} – {formatDisplayYmd(toDate)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={rangeMode === "TODAY" ? "default" : "outline"}
                onClick={() => {
                  setRangeMode("TODAY");
                  setFromDate(todayYmd);
                  setToDate(todayYmd);
                }}
              >
                Hôm nay
              </Button>
              <Button
                size="sm"
                variant={rangeMode === "WEEK" ? "default" : "outline"}
                onClick={() => {
                  setRangeMode("WEEK");
                  setFromDate(mondayYmd);
                  setToDate(todayYmd);
                }}
              >
                Tuần này
              </Button>
              <Button
                size="sm"
                variant={rangeMode === "MONTH" ? "default" : "outline"}
                onClick={() => {
                  setRangeMode("MONTH");
                  setFromDate(firstOfMonth);
                  setToDate(lastOfMonth);
                }}
              >
                Tháng này
              </Button>
              <Button
                size="sm"
                variant={rangeMode === "CUSTOM" ? "default" : "outline"}
                onClick={handleOpenCustomRange}
              >
                <CalendarRange className="size-3.5" />
                <span>Tùy chọn</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <div
          className={
            "border-border/60 bg-muted/25 flex flex-wrap border-y px-6 py-4 " +
            "items-baseline justify-between gap-2"
          }
        >
          <div className="flex flex-wrap items-baseline gap-3">
            <span
              className={
                "text-xs font-semibold tracking-wider uppercase " +
                "text-muted-foreground"
              }
            >
              Tổng tiền Tip
            </span>
            <strong
              className={
                "text-foreground text-2xl font-black tabular-nums sm:text-3xl"
              }
            >
              {formatVnd(totalTip)}
            </strong>
          </div>
          <span className="text-muted-foreground text-xs">
            {tipRows.length} giao dịch
          </span>
        </div>

        <CardContent className="pt-6">
          {tipRows.length === 0 ? (
            <EmptyState
              title="Chưa có khoản Tip nào trong khoảng thời gian này"
              description={
                "Khi khách chọn Tip và thanh toán thành công, khoản Tip " +
                "sẽ tự động ghi nhận tách riêng tại đây."
              }
            />
          ) : (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Bàn</TableHead>
                    <TableHead>Mã hóa đơn</TableHead>
                    <TableHead>Phương thức</TableHead>
                    <TableHead className="text-right">Tiền Tip</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tipRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        {formatPaidDateTime(row.paidAt ?? row.createdAt)}
                      </TableCell>
                      <TableCell>
                        <strong>Bàn {row.tableNumber}</strong>
                      </TableCell>
                      <TableCell>{row.receiptId ?? row.id}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            row.paymentStatus === "PAID_ONLINE"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {row.paymentStatus === "PAID_ONLINE"
                            ? "Chuyển khoản"
                            : "Tiền mặt"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-primary text-right font-bold">
                        {formatVnd(row.tipAmount ?? 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LargeTableBox>
          )}
        </CardContent>
      </Card>

      <Dialog open={customOpen} onOpenChange={setCustomOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Chọn khoảng thời gian</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 py-2 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground text-xs font-medium">
                Từ ngày
              </span>
              <DatePickerField
                value={draftFrom}
                placeholder="Từ ngày..."
                invalid={invalidDraftRange}
                onChange={(val) => {
                  if (val) setDraftFrom(val);
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground text-xs font-medium">
                Đến ngày
              </span>
              <DatePickerField
                value={draftTo}
                placeholder="Đến ngày..."
                invalid={invalidDraftRange}
                onChange={(val) => {
                  if (val) setDraftTo(val);
                }}
              />
            </div>
          </div>

          {invalidDraftRange ? (
            <p className="text-destructive text-xs font-medium">
              Ngày bắt đầu không được lớn hơn ngày kết thúc.
            </p>
          ) : null}

          <DialogFooter>
            <Button
              disabled={invalidDraftRange}
              onClick={handleConfirmCustomRange}
            >
              Xác nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TabsContent>
  );
}
