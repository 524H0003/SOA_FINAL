import {
  Download,
  Percent,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TabsContent } from "@/components/ui/tabs";
import {
  DatePickerField,
  KpiTile,
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  MenuItem,
  OrderRecord,
  PurchaseOrder,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import {
  type DailyColumnTotal,
  type DailyDishCell,
  buildMonthlyCogsMatrix,
  downloadMatrixCsv,
  toLocalYmd,
} from "./reportMatrixHelpers";

/** Props for Revenue & Daily COGS Matrix Report tab. */
export interface ReportsRevenueTabProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Active branch identifier. */
  readonly activeBranchId: string;
  /** Full menu catalog. */
  readonly menuItems: readonly MenuItem[];
  /** Ingredients used to resolve HTTT standard cost. */
  readonly ingredients: readonly Ingredient[];
  /** Purchase orders used to resolve fallback ingredient unit costs. */
  readonly purchaseOrders: readonly PurchaseOrder[];
  /** Branch and chain orders. */
  readonly orders: readonly OrderRecord[];
}

/** Formats compact VND for daily matrix cells (e.g. 1.250k). */
function formatCompactMoney(amount: number): string {
  if (amount <= 0) return "0";
  return `${Math.round(amount / 1000).toLocaleString("vi-VN")}k`;
}

/**
 * Clean monochrome Revenue & Daily COGS Matrix tab:
 * - Date range filter (`Từ ngày` - `Đến ngày`) using DatePickerField.
 * - Submit-based SearchField (click Tìm kiếm or press Enter).
 * - Parent container scrolls vertically; right child pane scrolls horizontally.
 */
export function ReportsRevenueTab({
  activeBranchName,
  activeBranchId,
  menuItems,
  ingredients,
  purchaseOrders,
  orders,
}: ReportsRevenueTabProps): React.JSX.Element {
  const now = new Date();
  const firstOfMonth = toLocalYmd(new Date(now.getFullYear(), now.getMonth(), 1));
  const todayYmd = toLocalYmd(now);

  const [fromDate, setFromDate] = useState<string>(firstOfMonth);
  const [toDate, setToDate] = useState<string>(todayYmd);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categories = useMemo(
    () => Array.from(new Set(menuItems.map((m) => m.category))),
    [menuItems],
  );

  const filteredMenuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (q.length > 0 && !item.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const matrix = useMemo(
    () =>
      buildMonthlyCogsMatrix({
        fromDate,
        toDate,
        activeBranchId,
        menuItems: filteredMenuItems,
        ingredients,
        purchaseOrders,
        orders,
      }),
    [
      fromDate,
      toDate,
      activeBranchId,
      filteredMenuItems,
      ingredients,
      purchaseOrders,
      orders,
    ],
  );

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  return (
    <TabsContent value="revenue">
      <Stack gap="lg">
        <Card>
          <CardHeader className="pb-4">
            <div
              className={
                "flex flex-col lg:flex-row lg:items-center " +
                "justify-between gap-4"
              }
            >
              <div>
                <CardTitle className="text-lg">
                  Báo cáo Doanh thu &amp; Chi tiết món theo ngày
                </CardTitle>
                <CardDescription>
                  {activeBranchName || "Chi nhánh hiện tại"} · Hiển thị{" "}
                  {matrix.dayCount} ngày trong kỳ lọc. Cuộn dọc ở khung ngoài
                  và kéo ngang ở cụm ngày bên phải.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() => downloadMatrixCsv(matrix)}
                disabled={matrix.rows.length === 0 || invalidRange}
              >
                <Download />
                Xuất Excel (CSV)
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Stack gap="md">
              <div className="flex flex-wrap lg:flex-nowrap items-end gap-3">
                <div className="flex flex-col gap-1 w-[165px] shrink-0">
                  <span className="text-xs font-medium text-muted-foreground">
                    Từ ngày
                  </span>
                  <DatePickerField
                    value={fromDate}
                    placeholder="Từ ngày..."
                    invalid={invalidRange}
                    onChange={(val) => {
                      if (val) setFromDate(val);
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1 w-[165px] shrink-0">
                  <span className="text-xs font-medium text-muted-foreground">
                    Đến ngày
                  </span>
                  <DatePickerField
                    value={toDate}
                    placeholder="Đến ngày..."
                    invalid={invalidRange}
                    onChange={(val) => {
                      if (val) setToDate(val);
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1 w-[190px] shrink-0">
                  <span className="text-xs font-medium text-muted-foreground">
                    Nhóm món ăn
                  </span>
                  <Select
                    value={selectedCategory}
                    onValueChange={(v) => {
                      if (v) setSelectedCategory(v);
                    }}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue>
                        {selectedCategory === "ALL"
                          ? "Tất cả nhóm món"
                          : selectedCategory}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Tất cả nhóm món</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1 flex-1 min-w-[240px]">
                  <span className="text-xs font-medium text-muted-foreground">
                    Tìm món ăn
                  </span>
                  <SearchField
                    fullWidth
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Tìm tên món..."
                  />
                </div>
              </div>

              {invalidRange ? (
                <p className="text-xs font-medium text-destructive">
                  Ngày bắt đầu không được lớn hơn ngày kết thúc.
                </p>
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiTile
            label="Tổng doanh thu nhà hàng"
            value={formatVnd(matrix.grandRevenue)}
            hint={`Tổng ${matrix.grandQty.toLocaleString("vi-VN")} lượt xuất bán`}
            action={<Wallet className="size-4 text-muted-foreground" />}
          />
          <KpiTile
            label="Tổng giá vốn (Cost)"
            value={formatVnd(matrix.grandCost)}
            hint="Tính theo định lượng BOM & bảng giá NVL"
            action={<UtensilsCrossed className="size-4 text-muted-foreground" />}
          />
          <KpiTile
            label="% Cost trung bình"
            value={`${matrix.grandCostPct.toFixed(1)}%`}
            hint="Tỷ lệ giá vốn trên tổng doanh thu"
            action={<Percent className="size-4 text-muted-foreground" />}
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <div
              className={
                "max-h-[64vh] overflow-y-auto rounded-xl border " +
                "border-border bg-background"
              }
            >
              {matrix.rows.length === 0 || invalidRange ? (
                <div className="px-6 py-14 text-center text-sm text-muted-foreground">
                  {invalidRange
                    ? "Vui lòng chọn khoảng Từ ngày — Đến ngày hợp lệ."
                    : "Không tìm thấy món ăn nào khớp với bộ lọc hiện tại."}
                </div>
              ) : (
                <div className="flex w-full items-start">
                  <div className="shrink-0 border-r-2 border-stone-300 bg-background">
                    <table className="border-collapse text-sm text-foreground">
                      <thead className="sticky top-0 z-20 bg-stone-100">
                        <tr className="h-[76px]">
                          <th
                            className={
                              "w-[210px] min-w-[210px] px-3.5 text-left " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Món ăn
                          </th>
                          <th
                            className={
                              "w-[64px] min-w-[64px] px-2 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            ĐVT
                          </th>
                          <th
                            className={
                              "w-[100px] min-w-[100px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Giá bán
                          </th>
                          <th
                            className={
                              "w-[104px] min-w-[104px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Tổng xuất
                          </th>
                          <th
                            className={
                              "w-[116px] min-w-[116px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Tổng Cost
                          </th>
                          <th
                            className={
                              "w-[86px] min-w-[86px] px-3 text-center " +
                              "font-bold border-b border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            % Cost
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {matrix.rows.map((row) => (
                          <tr
                            key={row.id}
                            className="h-12 hover:bg-stone-50 transition-colors"
                          >
                            <td
                              className={
                                "w-[210px] max-w-[210px] px-3.5 font-semibold " +
                                "border-b border-r border-border truncate"
                              }
                              title={row.name}
                            >
                              {row.name}
                            </td>
                            <td
                              className={
                                "px-2 text-center text-muted-foreground " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.unitLabel}
                            </td>
                            <td
                              className={
                                "px-3 text-center tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.price.toLocaleString("vi-VN")}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-bold tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.totalQty.toLocaleString("vi-VN")}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-medium tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.totalCost.toLocaleString("vi-VN")}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-semibold tabular-nums " +
                                "border-b border-border"
                              }
                            >
                              {row.totalCostPct.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 z-20 bg-stone-100 font-bold">
                        <tr className="h-12">
                          <td
                            colSpan={3}
                            className={
                              "px-3.5 text-left border-t-2 border-r " +
                              "border-stone-300"
                            }
                          >
                            Tổng cộng ({matrix.rows.length} món)
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-r border-stone-300"
                            }
                          >
                            {matrix.grandQty.toLocaleString("vi-VN")}
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-r border-stone-300"
                            }
                          >
                            {matrix.grandCost.toLocaleString("vi-VN")}
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-stone-300"
                            }
                          >
                            {matrix.grandCostPct.toFixed(1)}%
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="flex-1 min-w-0 overflow-x-auto">
                    <table
                      className={
                        "w-max min-w-full border-collapse text-sm text-foreground"
                      }
                    >
                      <thead className="sticky top-0 z-20 bg-stone-100">
                        <tr className="h-[38px]">
                          {matrix.dailyTotals.map((dt) => (
                            <th
                              key={dt.ymd}
                              colSpan={3}
                              className={
                                "px-3 text-center font-bold border-b " +
                                "border-r border-border min-w-[216px]"
                              }
                            >
                              Ngày {dt.shortDate}
                            </th>
                          ))}
                        </tr>
                        <tr className="h-[38px]">
                          {matrix.dailyTotals.map((dt) => (
                            <SubHeaderCells key={dt.ymd} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {matrix.rows.map((row) => (
                          <tr
                            key={row.id}
                            className="h-12 hover:bg-stone-50 transition-colors"
                          >
                            {row.days.map((cell) => (
                              <DayDataCells key={cell.ymd} cell={cell} />
                            ))}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 z-20 bg-stone-100 font-bold">
                        <tr className="h-12">
                          {matrix.dailyTotals.map((dt) => (
                            <DayTotalCells key={dt.ymd} total={dt} />
                          ))}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </Stack>
    </TabsContent>
  );
}

/** Sub-header 3-column cell for each calendar day. */
function SubHeaderCells(): React.JSX.Element {
  return (
    <>
      <th
        className={
          "w-[64px] min-w-[64px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        Xuất
      </th>
      <th
        className={
          "w-[84px] min-w-[84px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        Cost
      </th>
      <th
        className={
          "w-[72px] min-w-[72px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        %Cost
      </th>
    </>
  );
}

/** Props for DayDataCells. */
interface DayDataCellsProps {
  /** Daily dish cell metrics. */
  readonly cell: DailyDishCell;
}

/** Renders 3 centered monochrome daily cells (qty, cost, %cost) for one dish. */
function DayDataCells({ cell }: DayDataCellsProps): React.JSX.Element {
  const emptyCls =
    "px-2.5 text-center text-stone-300 border-b border-r border-border";
  const cellCls =
    "px-2.5 text-center tabular-nums border-b border-r border-border";
  if (cell.qty <= 0) {
    return (
      <>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
      </>
    );
  }
  return (
    <>
      <td className={cellCls}>{cell.qty}</td>
      <td className={cellCls}>{formatCompactMoney(cell.cost)}</td>
      <td className={`${cellCls} font-medium`}>{cell.costPct.toFixed(1)}%</td>
    </>
  );
}

/** Props for DayTotalCells. */
interface DayTotalCellsProps {
  /** Aggregated daily column totals. */
  readonly total: DailyColumnTotal;
}

/** Renders 3 centered monochrome daily total footer cells for one calendar day. */
function DayTotalCells({ total }: DayTotalCellsProps): React.JSX.Element {
  const emptyCls =
    "px-2.5 text-center text-stone-400 border-t-2 border-r border-stone-300";
  const cellCls =
    "px-2.5 text-center tabular-nums border-t-2 border-r border-stone-300";
  if (total.qty <= 0) {
    return (
      <>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
      </>
    );
  }
  return (
    <>
      <td className={cellCls}>{total.qty}</td>
      <td className={cellCls}>{formatCompactMoney(total.cost)}</td>
      <td className={cellCls}>{total.costPct.toFixed(1)}%</td>
    </>
  );
}
