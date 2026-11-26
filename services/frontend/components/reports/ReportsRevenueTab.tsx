import { CalendarRange, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { TabsContent } from "@/components/ui/tabs";
import {
  CenteredFormDialog,
  DatePickerField,
  FormFieldError,
  InlineRow,
  KpiTile,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { formatVnd } from "@/src/utils/formatters";

/** Period filter options for F&B revenue report. */
type ReportPeriod = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";

/** Single revenue bar data point with order count. */
interface RevenueBarPoint {
  /** Axis label e.g. 18h, T2, 20/11. */
  readonly label: string;
  /** Revenue in VND. */
  readonly amount: number;
  /** Number of paid orders in this bucket. */
  readonly orders: number;
}

/** Props for F&B Revenue Analytics tab. */
export interface ReportsRevenueTabProps {
  /** Current live shift revenue in VND. */
  readonly shiftRevenue: number;
  /** Number of paid orders in current shift. */
  readonly paidOrdersCount: number;
}

/** Builds deterministic revenue series for selected period or custom range. */
function buildSeries(
  period: ReportPeriod,
  fromYmd: string,
  toYmd: string,
  shiftRevenue: number,
  paidOrdersCount: number,
): readonly RevenueBarPoint[] {
  if (period === "TODAY") {
    return [
      { label: "10:00", amount: 1450000, orders: 4 },
      { label: "12:00", amount: 4200000, orders: 11 },
      { label: "14:00", amount: 2100000, orders: 6 },
      { label: "16:00", amount: 1150000, orders: 3 },
      { label: "18:00", amount: 5600000, orders: 14 },
      {
        label: "20:00",
        amount: 6800000 + shiftRevenue,
        orders: 16 + paidOrdersCount,
      },
    ];
  }
  if (period === "WEEK") {
    return [
      { label: "Thứ 2", amount: 14200000, orders: 34 },
      { label: "Thứ 3", amount: 12800000, orders: 31 },
      { label: "Thứ 4", amount: 15900000, orders: 39 },
      { label: "Thứ 5", amount: 17400000, orders: 42 },
      { label: "Thứ 6", amount: 24500000, orders: 58 },
      { label: "Thứ 7", amount: 31200000, orders: 74 },
      {
        label: "Chủ Nhật",
        amount: 28900000 + shiftRevenue,
        orders: 68 + paidOrdersCount,
      },
    ];
  }
  if (period === "MONTH") {
    return [
      { label: "Tuần 1", amount: 118000000, orders: 280 },
      { label: "Tuần 2", amount: 134500000, orders: 318 },
      { label: "Tuần 3", amount: 129000000, orders: 304 },
      {
        label: "Tuần 4",
        amount: 144900000 + shiftRevenue,
        orders: 342 + paidOrdersCount,
      },
    ];
  }

  const startMs = new Date(fromYmd).getTime();
  const endMs = new Date(toYmd).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return [];
  }
  const dayCount = Math.min(
    14,
    Math.max(1, Math.round((endMs - startMs) / 86400000) + 1),
  );
  const points: RevenueBarPoint[] = [];
  for (let i = 0; i < dayCount; i++) {
    const d = new Date(startMs + i * 86400000);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const seedVal = 13500000 + ((d.getDate() * 2700000) % 14000000);
    const isLast = i === dayCount - 1;
    points.push({
      label: `${dd}/${mm}`,
      amount: seedVal + (isLast ? shiftRevenue : 0),
      orders: Math.round(seedVal / 420000) + (isLast ? paidOrdersCount : 0),
    });
  }
  return points;
}

/**
 * F&B Revenue Report tab with Today / Week / Month / Custom Date Range filters
 * and a rich color-coded bar chart with gridlines and order averages.
 */
export function ReportsRevenueTab({
  shiftRevenue,
  paidOrdersCount,
}: ReportsRevenueTabProps): React.JSX.Element {
  const todayYmd = new Date().toISOString().slice(0, 10);
  const weekAgoYmd = new Date(Date.now() - 6 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [period, setPeriod] = useState<ReportPeriod>("WEEK");
  const [fromDate, setFromDate] = useState<string>(weekAgoYmd);
  const [toDate, setToDate] = useState<string>(todayYmd);
  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false);
  const [draftFrom, setDraftFrom] = useState<string>(weekAgoYmd);
  const [draftTo, setDraftTo] = useState<string>(todayYmd);
  const [rangeError, setRangeError] = useState<string>("");

  const series = buildSeries(
    period,
    fromDate,
    toDate,
    shiftRevenue,
    paidOrdersCount,
  );
  const maxAmount = Math.max(1, ...series.map((p) => p.amount));
  const totalRevenue = series.reduce((sum, p) => sum + p.amount, 0);
  const totalOrders = series.reduce((sum, p) => sum + p.orders, 0);
  const avgOrder =
    totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const periodButtons: readonly {
    /** Period key. */
    readonly id: ReportPeriod;
    /** Button label. */
    readonly label: string;
  }[] = [
    { id: "TODAY", label: "Hôm nay" },
    { id: "WEEK", label: "Tuần này" },
    { id: "MONTH", label: "Tháng này" },
    { id: "CUSTOM", label: "Tùy chọn ngày" },
  ];

  return (
    <TabsContent value="revenue">
      <Stack gap="lg">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiTile
            label="Tổng doanh thu kỳ"
            value={formatVnd(totalRevenue)}
            hint="Bao gồm tiền mặt & chuyển khoản VietQR"
            action={<Wallet className="size-4 text-muted-foreground" />}
          />
          <KpiTile
            label="Tổng số hóa đơn"
            value={`${totalOrders} đơn`}
            hint="Đơn đã thanh toán hoàn tất"
            action={<ShoppingBag className="size-4 text-muted-foreground" />}
          />
          <KpiTile
            label="Trung bình mỗi bàn"
            value={formatVnd(avgOrder)}
            hint="Giá trị bình quân / hóa đơn"
            action={<TrendingUp className="size-4 text-muted-foreground" />}
          />
        </div>

        <Card>
          <CardHeader>
            <Stack gap="md">
              <div
                className={
                  "flex flex-col sm:flex-row sm:items-center " +
                  "justify-between gap-3"
                }
              >
                <Stack gap="xs">
                  <CardTitle>Biểu đồ Doanh thu chi nhánh</CardTitle>
                  <CardDescription>
                    Theo dõi biến động doanh thu theo khung giờ, ngày, tuần hoặc
                    khoảng ngày tự chọn.
                  </CardDescription>
                </Stack>
                <InlineRow>
                  {periodButtons.map((btn) => (
                    <Button
                      key={btn.id}
                      size="sm"
                      variant={period === btn.id ? "default" : "outline"}
                      onClick={() => {
                        if (btn.id === "CUSTOM") {
                          setDraftFrom(fromDate);
                          setDraftTo(toDate);
                          setRangeError("");
                          setRangeModalOpen(true);
                          return;
                        }
                        setPeriod(btn.id);
                      }}
                    >
                      {btn.id === "CUSTOM" ? <CalendarRange /> : null}
                      {btn.label}
                    </Button>
                  ))}
                </InlineRow>
              </div>
            </Stack>
          </CardHeader>

          <CardContent>
            {series.length === 0 ? (
              <MutedText>
                Vui lòng chọn ngày bắt đầu nhỏ hơn hoặc bằng ngày kết thúc.
              </MutedText>
            ) : (
              <div className="relative h-72 flex items-end gap-3 pt-8 pb-2">
                {series.map((pt, idx) => {
                  const pct = Math.max(
                    8,
                    Math.round((pt.amount / maxAmount) * 100),
                  );
                  const isPeak = pt.amount === maxAmount;
                  const barColor = isPeak
                    ? "bg-amber-500 hover:bg-amber-600"
                    : idx === series.length - 1
                      ? "bg-emerald-500 hover:bg-emerald-600"
                      : "bg-sky-500/85 hover:bg-sky-600";
                  return (
                    <div
                      key={pt.label}
                      className={
                        "flex-1 flex flex-col items-center justify-end " +
                        "gap-2 h-full"
                      }
                    >
                      <span
                        className={
                          "text-[11px] font-bold text-foreground " +
                          "tabular-nums"
                        }
                      >
                        {Math.round(pt.amount / 1000).toLocaleString("vi-VN")}k
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full rounded-t-xl transition-all ${barColor}`}
                          title={
                            `${pt.label}: ${formatVnd(pt.amount)} ` +
                            `(${pt.orders} đơn)`
                          }
                        />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {pt.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </Stack>

      <CenteredFormDialog
        open={rangeModalOpen}
        onOpenChange={setRangeModalOpen}
        title="Chọn khoảng thời gian báo cáo"
        description="Chọn ngày bắt đầu và ngày kết thúc để xem biểu đồ doanh thu."
        footer={
          <Button
            onClick={() => {
              if (!draftFrom || !draftTo) {
                setRangeError("Vui lòng chọn đầy đủ Từ ngày và Đến ngày.");
                return;
              }
              if (draftTo < draftFrom) {
                setRangeError("Đến ngày phải từ Từ ngày trở đi.");
                return;
              }
              setFromDate(draftFrom);
              setToDate(draftTo);
              setPeriod("CUSTOM");
              setRangeModalOpen(false);
            }}
          >
            Xem biểu đồ
          </Button>
        }
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="rep-from">Từ ngày</Label>
            <DatePickerField
              id="rep-from"
              value={draftFrom}
              invalid={rangeError.length > 0}
              onChange={(v) => {
                setDraftFrom(v);
                setRangeError("");
              }}
            />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="rep-to">Đến ngày</Label>
            <DatePickerField
              id="rep-to"
              value={draftTo}
              invalid={rangeError.length > 0}
              onChange={(v) => {
                setDraftTo(v);
                setRangeError("");
              }}
            />
          </Stack>
          <FormFieldError message={rangeError || undefined} />
        </Stack>
      </CenteredFormDialog>
    </TabsContent>
  );
}
