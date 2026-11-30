import {
  CalendarRange,
  Coins,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
} from "@/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import type { ApiRevenueCostMatrix } from "@/src/services/RealRestaurantService";
import { toNum } from "@/src/services/real-service/utils";
import { formatVnd } from "@/src/utils/formatters";

/** Period filter options for UC-040 F&B revenue & BOM cost report. */
type ReportPeriod = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";

/** Normalized daily financial matrix row for chart and responsive table. */
interface NormalizedMatrixRow {
  readonly reportDate: string;
  readonly orderCount: number;
  readonly foodRevenue: number;
  readonly voucherCost: number;
  readonly netRevenue: number;
  readonly bomCost: number;
  readonly costRatioPct: number;
  readonly grossProfit: number;
  readonly tipPool: number;
}

/** Props for F&B Revenue & BOM Cost Matrix tab. */
export interface ReportsRevenueTabProps {
  /** Active branch UUID for live UC-040 query. */
  readonly branchId?: string;
  /** Current live shift revenue in VND (fallback when offline). */
  readonly shiftRevenue: number;
  /** Number of paid orders in current shift. */
  readonly paidOrdersCount: number;
}

/** Computes YYYY-MM-DD shifted by a day delta. */
function shiftYmd(daysOffset: number): string {
  return new Date(Date.now() + daysOffset * 86400000).toISOString().slice(0, 10);
}

/** Resolves inclusive date window for preset period filters. */
function resolveRange(
  period: ReportPeriod,
  customFrom: string,
  customTo: string,
): { readonly from: string; readonly to: string } {
  const today = shiftYmd(0);
  if (period === "TODAY") {
    return { from: today, to: today };
  }
  if (period === "WEEK") {
    return { from: shiftYmd(-6), to: today };
  }
  if (period === "MONTH") {
    return { from: shiftYmd(-29), to: today };
  }
  return { from: customFrom, to: customTo };
}

/**
 * UC-040 F&B Revenue, BOM Cost Matrix, and separated Tip Pool (BR-023) tab
 * featuring live promotion-service queries, bar chart, and an accessible
 * container-query responsive data table.
 */
export function ReportsRevenueTab({
  branchId,
  shiftRevenue,
  paidOrdersCount,
}: ReportsRevenueTabProps): React.JSX.Element {
  const { state, getRevenueCostMatrix } = useRestaurant();
  const activeBranchId = branchId ?? state.activeBranchId;

  const [period, setPeriod] = useState<ReportPeriod>("WEEK");
  const [fromDate, setFromDate] = useState<string>(() => shiftYmd(-6));
  const [toDate, setToDate] = useState<string>(() => shiftYmd(0));
  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false);
  const [draftFrom, setDraftFrom] = useState<string>(() => shiftYmd(-6));
  const [draftTo, setDraftTo] = useState<string>(() => shiftYmd(0));
  const [rangeError, setRangeError] = useState<string>("");
  const [matrix, setMatrix] = useState<ApiRevenueCostMatrix | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const range = useMemo(
    () => resolveRange(period, fromDate, toDate),
    [period, fromDate, toDate],
  );

  useEffect(() => {
    if (!activeBranchId) {
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    void getRevenueCostMatrix(activeBranchId, range.from, range.to).then(
      (res) => {
        if (cancelled) {
          return;
        }
        setIsLoading(false);
        if (res.ok && res.data) {
          setMatrix(res.data);
        } else {
          setMatrix(null);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [activeBranchId, range.from, range.to, getRevenueCostMatrix]);

  const rows: readonly NormalizedMatrixRow[] = useMemo(() => {
    if (matrix && matrix.daily_rows.length > 0) {
      return matrix.daily_rows.map((r) => ({
        reportDate: r.report_date,
        orderCount: r.order_count,
        foodRevenue: toNum(r.food_revenue),
        voucherCost: toNum(r.voucher_discount_cost),
        netRevenue: toNum(r.net_revenue),
        bomCost: toNum(r.bom_ingredient_cost),
        costRatioPct: toNum(r.cost_ratio_pct),
        grossProfit: toNum(r.gross_profit),
        tipPool: toNum(r.tip_pool_total),
      }));
    }
    if (shiftRevenue > 0 || paidOrdersCount > 0) {
      return [
        {
          reportDate: shiftYmd(0),
          orderCount: paidOrdersCount,
          foodRevenue: shiftRevenue,
          voucherCost: 0,
          netRevenue: shiftRevenue,
          bomCost: 0,
          costRatioPct: 0,
          grossProfit: shiftRevenue,
          tipPool: 0,
        },
      ];
    }
    return [];
  }, [matrix, shiftRevenue, paidOrdersCount]);

  const totalNetRevenue = matrix
    ? toNum(matrix.total_net_revenue)
    : rows.reduce((s, r) => s + r.netRevenue, 0);
  const totalBomCost = matrix
    ? toNum(matrix.total_bom_ingredient_cost)
    : rows.reduce((s, r) => s + r.bomCost, 0);
  const avgCostRatio = matrix
    ? toNum(matrix.average_cost_ratio_pct)
    : totalNetRevenue > 0
      ? Number(((totalBomCost / totalNetRevenue) * 100).toFixed(2))
      : 0;
  const totalGrossProfit = matrix
    ? toNum(matrix.total_gross_profit)
    : totalNetRevenue - totalBomCost;
  const totalTipPool = matrix
    ? toNum(matrix.total_tip_pool)
    : rows.reduce((s, r) => s + r.tipPool, 0);
  const totalOrders = matrix
    ? matrix.total_orders
    : rows.reduce((s, r) => s + r.orderCount, 0);
  const maxRevenue = Math.max(1, ...rows.map((r) => r.netRevenue));

  const periodButtons: readonly {
    readonly id: ReportPeriod;
    readonly label: string;
  }[] = [
    { id: "TODAY", label: "Hôm nay" },
    { id: "WEEK", label: "7 ngày qua" },
    { id: "MONTH", label: "30 ngày qua" },
    { id: "CUSTOM", label: "Tùy chọn ngày" },
  ];

  return (
    <TabsContent value="revenue">
      <Stack gap="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile
            label="Doanh thu thuần (trừ Tip)"
            value={formatVnd(totalNetRevenue)}
            hint={`${totalOrders} đơn hoàn tất · Không gộp quỹ Tip (BR-023)`}
            action={<Wallet className="text-muted-foreground size-4" />}
          />
          <KpiTile
            label="Giá vốn BOM & % Cost"
            value={formatVnd(totalBomCost)}
            hint={`Tỷ lệ giá vốn BOM: ${avgCostRatio.toFixed(1)}%`}
            action={<Percent className="text-muted-foreground size-4" />}
          />
          <KpiTile
            label="Lợi nhuận gộp"
            value={formatVnd(totalGrossProfit)}
            hint="Doanh thu thuần trừ giá vốn nguyên liệu BOM"
            action={<TrendingUp className="text-muted-foreground size-4" />}
          />
          <KpiTile
            label="Quỹ Tiền Tip (Tách biệt)"
            value={formatVnd(totalTipPool)}
            hint="Hạch toán riêng cho nhân viên theo BR-023"
            action={<Coins className="text-muted-foreground size-4" />}
          />
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <Stack gap="xs">
                <InlineRow gap="xs">
                  <CardTitle>Ma trận Doanh thu & Giá vốn BOM (UC-040)</CardTitle>
                  {isLoading ? (
                    <Badge variant="secondary">Đang đồng bộ...</Badge>
                  ) : null}
                </InlineRow>
                <CardDescription>
                  Kỳ báo cáo: {range.from} đến {range.to} · Doanh thu món, chi
                  phí voucher, giá vốn nguyên liệu BOM và quỹ tiền Tip tách biệt.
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
          </CardHeader>

          <CardContent>
            <Stack gap="lg">
              {rows.length === 0 ? (
                <MutedText>
                  Chưa có dữ liệu đơn hàng hoàn tất trong khoảng thời gian đã
                  chọn.
                </MutedText>
              ) : (
                <>
                  <div className="relative flex h-56 items-end gap-3 pt-6 pb-2">
                    {rows.map((pt, idx) => {
                      const pct = Math.max(
                        8,
                        Math.round((pt.netRevenue / maxRevenue) * 100),
                      );
                      const isPeak = pt.netRevenue === maxRevenue;
                      const barColor = isPeak
                        ? "bg-amber-500 hover:bg-amber-600"
                        : idx === rows.length - 1
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : "bg-sky-500/85 hover:bg-sky-600";
                      return (
                        <div
                          key={pt.reportDate}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="text-foreground text-[11px] font-bold tabular-nums">
                            {Math.round(pt.netRevenue / 1000).toLocaleString(
                              "vi-VN",
                            )}
                            k
                          </span>
                          <div className="flex w-full flex-1 items-end">
                            <div
                              style={{ height: `${pct}%` }}
                              className={`w-full rounded-t-xl transition-all ${barColor}`}
                              title={
                                `${pt.reportDate}: ${formatVnd(pt.netRevenue)} ` +
                                `(${pt.orderCount} đơn)`
                              }
                            />
                          </div>
                          <span className="text-muted-foreground text-xs font-semibold">
                            {pt.reportDate.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className="responsive-table-wrap"
                    tabIndex={0}
                    role="region"
                    aria-labelledby="revenue-matrix-caption"
                  >
                    <table className="responsive-data-table">
                      <caption id="revenue-matrix-caption">
                        Chi tiết Doanh thu thuần, Giá vốn BOM và Quỹ Tip theo
                        ngày ({range.from} – {range.to})
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Ngày</th>
                          <th scope="col">Đơn</th>
                          <th scope="col">Doanh thu món</th>
                          <th scope="col">Voucher</th>
                          <th scope="col">Doanh thu thuần</th>
                          <th scope="col">Giá vốn BOM</th>
                          <th scope="col">% Cost</th>
                          <th scope="col">Lợi nhuận gộp</th>
                          <th scope="col">Quỹ Tip (BR-023)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.reportDate}>
                            <th scope="row">{row.reportDate}</th>
                            <td data-label="Đơn">{row.orderCount}</td>
                            <td data-label="Doanh thu món">
                              {formatVnd(row.foodRevenue)}
                            </td>
                            <td data-label="Voucher">
                              {formatVnd(row.voucherCost)}
                            </td>
                            <td data-label="Doanh thu thuần">
                              <strong>{formatVnd(row.netRevenue)}</strong>
                            </td>
                            <td data-label="Giá vốn BOM">
                              {formatVnd(row.bomCost)}
                            </td>
                            <td data-label="% Cost">
                              {row.costRatioPct.toFixed(1)}%
                            </td>
                            <td data-label="Lợi nhuận gộp">
                              {formatVnd(row.grossProfit)}
                            </td>
                            <td data-label="Quỹ Tip (BR-023)">
                              {formatVnd(row.tipPool)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <CenteredFormDialog
        open={rangeModalOpen}
        onOpenChange={setRangeModalOpen}
        title="Chọn khoảng thời gian báo cáo"
        description="Chọn ngày bắt đầu và ngày kết thúc để truy vấn Ma trận Doanh thu & BOM."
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
            Xem báo cáo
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
