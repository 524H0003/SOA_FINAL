import { MessageSquareQuote, Star, TrendingUp } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import { formatVnd } from "@/src/utils/formatters";

/** Period filter for revenue bar chart. */
type RevenuePeriod = "DAY" | "WEEK" | "MONTH";

/** Single bar data point in the revenue chart. */
interface RevenuePoint {
  /** Axis label e.g. T2, 18h, Tuần 1. */
  readonly label: string;
  /** Revenue amount in VND. */
  readonly amount: number;
}

/** Customer feedback entry displayed on manager dashboard. */
interface CustomerFeedbackItem {
  /** Unique feedback identifier. */
  readonly id: string;
  /** Dining table code. */
  readonly tableNumber: string;
  /** Star rating from 1 to 5. */
  readonly rating: number;
  /** Customer comment text. */
  readonly comment: string;
  /** Human-readable time label. */
  readonly timeLabel: string;
}

const SAMPLE_FEEDBACKS: readonly CustomerFeedbackItem[] = [
  {
    id: "FB-01",
    tableNumber: "B01",
    rating: 5,
    comment: "Nước lẩu Thái Tomyum đậm vị, thịt bò Mỹ tươi và lên món nhanh.",
    timeLabel: "30 phút trước",
  },
  {
    id: "FB-02",
    tableNumber: "B05",
    rating: 5,
    comment: "Nhân viên phục vụ nhiệt tình, châm nước lẩu liên tục.",
    timeLabel: "1 giờ trước",
  },
  {
    id: "FB-03",
    tableNumber: "B03",
    rating: 4,
    comment: "Đồ ăn ngon, quầy nước chấm đa dạng. Mong cuối tuần thêm bàn.",
    timeLabel: "2 giờ trước",
  },
];

/** Props for Manager Dashboard Revenue Chart & Customer Feedback section. */
export interface DashboardAnalyticsSectionProps {
  /** Current shift paid revenue in VND added to latest period bar. */
  readonly shiftRevenue: number;
}

/** Builds chart series for Day, Week, or Month including live shift revenue. */
function buildRevenueSeries(
  period: RevenuePeriod,
  shiftRevenue: number,
): readonly RevenuePoint[] {
  if (period === "DAY") {
    return [
      { label: "10h", amount: 1450000 },
      { label: "12h", amount: 4200000 },
      { label: "14h", amount: 2100000 },
      { label: "16h", amount: 1150000 },
      { label: "18h", amount: 5600000 },
      { label: "20h", amount: 6800000 + shiftRevenue },
    ];
  }
  if (period === "WEEK") {
    return [
      { label: "T2", amount: 14200000 },
      { label: "T3", amount: 12800000 },
      { label: "T4", amount: 15900000 },
      { label: "T5", amount: 17400000 },
      { label: "T6", amount: 24500000 },
      { label: "T7", amount: 31200000 },
      { label: "CN", amount: 28900000 + shiftRevenue },
    ];
  }
  return [
    { label: "Tuần 1", amount: 118000000 },
    { label: "Tuần 2", amount: 134500000 },
    { label: "Tuần 3", amount: 129000000 },
    { label: "Tuần 4", amount: 144900000 + shiftRevenue },
  ];
}

/**
 * Manager analytics section featuring an interactive Day/Week/Month revenue bar
 * chart and live customer rating/feedback stream.
 */
export function DashboardAnalyticsSection({
  shiftRevenue,
}: DashboardAnalyticsSectionProps): React.JSX.Element {
  const [period, setPeriod] = useState<RevenuePeriod>("DAY");
  const series = buildRevenueSeries(period, shiftRevenue);
  const maxAmount = Math.max(1, ...series.map((p) => p.amount));
  const totalPeriodRevenue = series.reduce((sum, p) => sum + p.amount, 0);

  const periodOptions: readonly {
    /** Period key. */
    readonly id: RevenuePeriod;
    /** Button label. */
    readonly label: string;
  }[] = [
    { id: "DAY", label: "Ngày" },
    { id: "WEEK", label: "Tuần" },
    { id: "MONTH", label: "Tháng" },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <div
            className={
              "flex flex-col sm:flex-row sm:items-center " +
              "justify-between gap-3"
            }
          >
            <Stack gap="xs">
              <CardTitle>
                <InlineRow>
                  <TrendingUp className="size-5" />
                  <span>Biểu đồ Doanh thu</span>
                </InlineRow>
              </CardTitle>
              <CardDescription>
                Tổng kỳ đang xem:{" "}
                <strong>{formatVnd(totalPeriodRevenue)}</strong>
              </CardDescription>
            </Stack>
            <InlineRow>
              {periodOptions.map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={period === opt.id ? "default" : "outline"}
                  onClick={() => setPeriod(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </InlineRow>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex h-60 items-end gap-3 pt-6">
            {series.map((pt) => {
              const pct = Math.max(
                8,
                Math.round((pt.amount / maxAmount) * 100),
              );
              return (
                <div
                  key={pt.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span
                    className={
                      "text-muted-foreground text-[11px] font-semibold " +
                      "tabular-nums"
                    }
                  >
                    {Math.round(pt.amount / 1000).toLocaleString("vi-VN")}k
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={
                        "bg-primary/85 w-full rounded-t-xl " +
                        "hover:bg-primary transition-all"
                      }
                      title={`${pt.label}: ${formatVnd(pt.amount)}`}
                    />
                  </div>
                  <span className="text-foreground text-xs font-bold">
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>
              <InlineRow>
                <MessageSquareQuote className="size-5" />
                <span>Phản hồi khách hàng</span>
              </InlineRow>
            </CardTitle>
            <Badge variant="secondary">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              4.7 / 5.0
            </Badge>
          </InlineRow>
          <CardDescription>
            Đánh giá mới nhất từ bàn ăn sau khi dùng bữa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap="sm">
            {SAMPLE_FEEDBACKS.map((fb) => (
              <SurfaceBox key={fb.id}>
                <Stack gap="xs">
                  <InlineRow justify="between">
                    <InlineRow>
                      <Badge variant="outline">Bàn {fb.tableNumber}</Badge>
                      <span className="text-xs font-bold text-amber-600">
                        {fb.rating}★
                      </span>
                    </InlineRow>
                    <MutedText>{fb.timeLabel}</MutedText>
                  </InlineRow>
                  <span className="text-foreground/90 text-xs leading-relaxed">
                    {fb.comment}
                  </span>
                </Stack>
              </SurfaceBox>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </div>
  );
}
