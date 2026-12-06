import {
  Banknote,
  CalendarRange,
  Download,
  QrCode,
  Wallet,
} from "lucide-react";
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
  KpiTile,
  LargeTableBox,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { OrderRecord } from "@/src/types/restaurant";
import { formatTimeShort, formatVnd } from "@/src/utils/formatters";

import { toLocalYmd } from "./reportMatrixHelpers";

/** Props accepted by ReportsNetRevenueSection. */
export interface ReportsNetRevenueSectionProps {
  /** Active branch identifier. */
  readonly activeBranchId: string;
  /** Paid & historical orders used to consolidate session bills. */
  readonly orders: readonly OrderRecord[];
}

type RevenueRangeMode = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";
type PaymentFilter = "ALL" | "PAID_ONLINE" | "PAID_CASH";

interface ConsolidatedSessionBill {
  readonly key: string;
  readonly tableNumber: string;
  readonly paidIso: string;
  readonly paymentMethod: "PAID_ONLINE" | "PAID_CASH";
  readonly voucherCodes: readonly string[];
  readonly discountAmount: number;
  readonly finalTotal: number; // food total only (excludes tip)
  readonly tipAmount: number;
}

/** Formats `YYYY-MM-DD` string into `DD/MM/YYYY`. */
function formatDisplayYmd(ymd: string): string {
  return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;
}

/** Formats ISO timestamp into concise local `DD/MM/YYYY · HH:mm`. */
function formatPaidDateTime(iso: string): string {
  const local = toLocalYmd(new Date(iso));
  return `${formatDisplayYmd(local)} · ${formatTimeShort(iso)}`;
}

/** Escapes a single CSV cell for Vietnamese Excel compatibility. */
function escapeCsv(value: string | number): string {
  const raw = String(value);
  return `"${raw.replaceAll('"', '""')}"`;
}

/** Exports consolidated revenue bills to a UTF-8 BOM CSV ledger file. */
function downloadRevenueCsv(
  bills: readonly ConsolidatedSessionBill[],
  fromDate: string,
  toDate: string,
  totals: {
    readonly total: number;
    readonly online: number;
    readonly cash: number;
    readonly tips: number;
  },
): void {
  const rows: string[] = [
    [escapeCsv("BÁO CÁO DOANH THU BÁN HÀNG")].join(","),
    [
      escapeCsv(
        `Kỳ đối soát: ${formatDisplayYmd(fromDate)} - ${formatDisplayYmd(toDate)}`,
      ),
    ].join(","),
    [escapeCsv("Tổng doanh thu món ăn (VND)"), escapeCsv(totals.total)].join(
      ",",
    ),
    [escapeCsv("Chuyển khoản Online (VND)"), escapeCsv(totals.online)].join(
      ",",
    ),
    [escapeCsv("Tiền mặt (VND)"), escapeCsv(totals.cash)].join(","),
    [escapeCsv("Tổng tiền tip (VND)"), escapeCsv(totals.tips)].join(","),
    "",
    [
      escapeCsv("STT"),
      escapeCsv("Thời gian thanh toán"),
      escapeCsv("Bàn"),
      escapeCsv("Hình thức thanh toán"),
      escapeCsv("Mã ưu đãi"),
      escapeCsv("Giảm giá (VND)"),
      escapeCsv("Thực thu món ăn (VND)"),
      escapeCsv("Tip (VND)"),
    ].join(","),
  ];

  bills.forEach((bill, idx) => {
    rows.push(
      [
        escapeCsv(idx + 1),
        escapeCsv(formatPaidDateTime(bill.paidIso)),
        escapeCsv(bill.tableNumber ? `Bàn ${bill.tableNumber}` : "—"),
        escapeCsv(
          bill.paymentMethod === "PAID_ONLINE" ? "Chuyển khoản" : "Tiền mặt",
        ),
        escapeCsv(bill.voucherCodes.join(", ") || "—"),
        escapeCsv(bill.discountAmount),
        escapeCsv(bill.finalTotal),
        escapeCsv(bill.tipAmount),
      ].join(","),
    );
  });

  rows.push(
    [
      escapeCsv(""),
      escapeCsv("TỔNG CỘNG"),
      escapeCsv(""),
      escapeCsv(""),
      escapeCsv(""),
      escapeCsv(bills.reduce((s, b) => s + b.discountAmount, 0)),
      escapeCsv(bills.reduce((s, b) => s + b.finalTotal, 0)),
      escapeCsv(bills.reduce((s, b) => s + b.tipAmount, 0)),
    ].join(","),
  );

  const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bao-cao-doanh-thu-${fromDate}_${toDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Pure financial revenue report tab consolidating end-of-meal session bills
 * into Online (SePay VietQR) and Cash channels without inventory/COGS mixing.
 */
export function ReportsNetRevenueSection({
  activeBranchId,
  orders,
}: ReportsNetRevenueSectionProps): React.JSX.Element {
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

  const [rangeMode, setRangeMode] = useState<RevenueRangeMode>("MONTH");
  const [fromDate, setFromDate] = useState<string>(firstOfMonth);
  const [toDate, setToDate] = useState<string>(lastOfMonth);
  const [methodFilter, setMethodFilter] = useState<PaymentFilter>("ALL");
  const [customOpen, setCustomOpen] = useState<boolean>(false);
  const [draftFrom, setDraftFrom] = useState<string>(firstOfMonth);
  const [draftTo, setDraftTo] = useState<string>(lastOfMonth);

  const invalidDraftRange = draftFrom > draftTo;

  const sessionBills = useMemo(() => {
    if (fromDate > toDate) {
      return [];
    }
    const grouped = new Map<string, OrderRecord[]>();
    for (const o of orders) {
      if (
        o.branchId !== activeBranchId ||
        o.status === "CANCELLED" ||
        o.paymentStatus === "UNPAID"
      ) {
        continue;
      }
      const key = o.sessionId || o.id;
      const list = grouped.get(key) ?? [];
      list.push(o);
      grouped.set(key, list);
    }

    const bills: ConsolidatedSessionBill[] = [];
    for (const [key, group] of grouped.entries()) {
      const hasCash = group.some((o) => o.paymentStatus === "PAID_CASH");
      const latestIso = group.reduce(
        (latest, o) => {
          const ts = o.paidAt ?? o.createdAt;
          return ts > latest ? ts : latest;
        },
        group[0]?.paidAt ?? group[0]?.createdAt ?? "",
      );
      const paidYmd = toLocalYmd(new Date(latestIso));
      if (paidYmd < fromDate || paidYmd > toDate) {
        continue;
      }
      const voucherCodes = Array.from(
        new Set(
          group
            .map((o) => o.voucherCode)
            .filter((v): v is string => Boolean(v)),
        ),
      );
      const groupTipAmount = group.reduce((s, o) => s + (o.tipAmount ?? 0), 0);
      const groupFoodTotal =
        group.reduce((s, o) => s + o.finalTotal, 0) - groupTipAmount;
      bills.push({
        key,
        tableNumber: group.find((o) => o.tableNumber)?.tableNumber ?? "",
        paidIso: latestIso,
        paymentMethod: hasCash ? "PAID_CASH" : "PAID_ONLINE",
        voucherCodes,
        discountAmount: group.reduce((s, o) => s + o.discountAmount, 0),
        finalTotal: groupFoodTotal,
        tipAmount: groupTipAmount,
      });
    }

    return bills.sort((a, b) => b.paidIso.localeCompare(a.paidIso));
  }, [orders, activeBranchId, fromDate, toDate]);

  const onlineBills = sessionBills.filter(
    (b) => b.paymentMethod === "PAID_ONLINE",
  );
  const cashBills = sessionBills.filter((b) => b.paymentMethod === "PAID_CASH");
  const totalRevenue = sessionBills.reduce((s, b) => s + b.finalTotal, 0);
  const onlineRevenue = onlineBills.reduce((s, b) => s + b.finalTotal, 0);
  const cashRevenue = cashBills.reduce((s, b) => s + b.finalTotal, 0);
  const totalTips = sessionBills.reduce((s, b) => s + b.tipAmount, 0);

  const visibleBills = useMemo(() => {
    if (methodFilter === "ALL") {
      return sessionBills;
    }
    return sessionBills.filter((b) => b.paymentMethod === methodFilter);
  }, [sessionBills, methodFilter]);

  function handleOpenCustomRange(): void {
    setDraftFrom(fromDate);
    setDraftTo(toDate);
    setCustomOpen(true);
  }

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
    <TabsContent value="revenue">
      <Stack gap="lg">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <CardTitle>Doanh thu bán hàng</CardTitle>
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
                  Tùy chọn
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <KpiTile
                label="Tổng doanh thu"
                value={formatVnd(totalRevenue)}
                hint={`${sessionBills.length} hóa đơn đã thanh toán`}
                action={<Wallet className="text-muted-foreground size-4" />}
              />
              <KpiTile
                label="Chuyển khoản Online"
                value={formatVnd(onlineRevenue)}
                hint={`${onlineBills.length} hóa đơn chuyển khoản`}
                action={<QrCode className="text-muted-foreground size-4" />}
              />
              <KpiTile
                label="Tiền mặt"
                value={formatVnd(cashRevenue)}
                hint={`${cashBills.length} hóa đơn tại quầy`}
                action={<Banknote className="text-muted-foreground size-4" />}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={methodFilter === "ALL" ? "default" : "outline"}
                  onClick={() => setMethodFilter("ALL")}
                >
                  Tất cả
                </Button>
                <Button
                  size="sm"
                  variant={
                    methodFilter === "PAID_ONLINE" ? "default" : "outline"
                  }
                  onClick={() => setMethodFilter("PAID_ONLINE")}
                >
                  Chuyển khoản
                </Button>
                <Button
                  size="sm"
                  variant={methodFilter === "PAID_CASH" ? "default" : "outline"}
                  onClick={() => setMethodFilter("PAID_CASH")}
                >
                  Tiền mặt
                </Button>
              </div>

              <Button
                size="sm"
                variant="outline"
                disabled={visibleBills.length === 0}
                onClick={() =>
                  downloadRevenueCsv(visibleBills, fromDate, toDate, {
                    total: totalRevenue,
                    online: onlineRevenue,
                    cash: cashRevenue,
                    tips: totalTips,
                  })
                }
              >
                <Download className="size-3.5" />
                Xuất Excel
              </Button>
            </div>

            {visibleBills.length === 0 ? (
              <EmptyState
                title="Chưa có hóa đơn thanh toán trong khoảng thời gian này"
                description={
                  "Các hóa đơn thu tiền mặt hoặc chuyển khoản " +
                  "VietQR thành công sẽ tự động tổng hợp tại đây."
                }
              />
            ) : (
              <LargeTableBox>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Thời gian</TableHead>
                      <TableHead>Bàn</TableHead>
                      <TableHead>Hình thức</TableHead>
                      <TableHead>Ưu đãi</TableHead>
                      <TableHead className="text-right">Thành tiền</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleBills.map((bill) => (
                      <TableRow key={bill.key}>
                        <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                          {formatPaidDateTime(bill.paidIso)}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {bill.tableNumber ? `Bàn ${bill.tableNumber}` : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              bill.paymentMethod === "PAID_ONLINE"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {bill.paymentMethod === "PAID_ONLINE"
                              ? "Chuyển khoản"
                              : "Tiền mặt"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {bill.voucherCodes.length > 0 ||
                          bill.discountAmount > 0 ? (
                            <span className="inline-flex items-center gap-1.5">
                              {bill.voucherCodes.length > 0 ? (
                                <Badge variant="outline">
                                  {bill.voucherCodes.join(", ")}
                                </Badge>
                              ) : null}
                              {bill.discountAmount > 0 ? (
                                <span className="text-muted-foreground text-xs tabular-nums">
                                  -{formatVnd(bill.discountAmount)}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-foreground text-right font-bold tabular-nums">
                          {formatVnd(bill.finalTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </LargeTableBox>
            )}
          </CardContent>
        </Card>
      </Stack>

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
