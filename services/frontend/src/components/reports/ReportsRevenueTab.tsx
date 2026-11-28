import { Download, Percent, UtensilsCrossed, Wallet } from "lucide-react";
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
  buildMonthlyCogsMatrix,
  downloadMatrixCsv,
  toLocalYmd,
} from "./reportMatrixHelpers";
import { ReportsCogsMatrixTable } from "./ReportsCogsMatrixTable";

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

/**
 * Clean monochrome Revenue & Daily COGS Matrix tab:
 *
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
  const firstOfMonth = toLocalYmd(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const lastOfMonth = toLocalYmd(
    new Date(now.getFullYear(), now.getMonth() + 1, 0),
  );

  const [fromDate, setFromDate] = useState<string>(firstOfMonth);
  const [toDate, setToDate] = useState<string>(lastOfMonth);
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
                  {matrix.dayCount} ngày trong kỳ lọc. Cuộn dọc ở khung ngoài và
                  kéo ngang ở cụm ngày bên phải.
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
              <div className="flex flex-wrap items-end gap-3 lg:flex-nowrap">
                <div className="flex w-[165px] shrink-0 flex-col gap-1">
                  <span className="text-muted-foreground text-xs font-medium">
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

                <div className="flex w-[165px] shrink-0 flex-col gap-1">
                  <span className="text-muted-foreground text-xs font-medium">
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

                <div className="flex w-[190px] shrink-0 flex-col gap-1">
                  <span className="text-muted-foreground text-xs font-medium">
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

                <div className="flex min-w-[240px] flex-1 flex-col gap-1">
                  <span className="text-muted-foreground text-xs font-medium">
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
                <p className="text-destructive text-xs font-medium">
                  Ngày bắt đầu không được lớn hơn ngày kết thúc.
                </p>
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiTile
            label="Tổng doanh thu nhà hàng"
            value={formatVnd(matrix.grandRevenue)}
            hint={`Tổng ${matrix.grandQty.toLocaleString("vi-VN")} lượt xuất bán`}
            action={<Wallet className="text-muted-foreground size-4" />}
          />
          <KpiTile
            label="Tổng giá vốn (Cost)"
            value={formatVnd(matrix.grandCost)}
            hint="Tính theo định lượng BOM & bảng giá NVL"
            action={
              <UtensilsCrossed className="text-muted-foreground size-4" />
            }
          />
          <KpiTile
            label="% Cost trung bình"
            value={`${matrix.grandCostPct.toFixed(1)}%`}
            hint="Tỷ lệ giá vốn trên tổng doanh thu"
            action={<Percent className="text-muted-foreground size-4" />}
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
                <div className="text-muted-foreground px-6 py-14 text-center text-sm">
                  {invalidRange
                    ? "Vui lòng chọn khoảng Từ ngày — Đến ngày hợp lệ."
                    : "Không tìm thấy món ăn nào khớp với bộ lọc hiện tại."}
                </div>
              ) : (
                <ReportsCogsMatrixTable matrix={matrix} />
              )}
            </div>
          </CardContent>
        </Card>
      </Stack>
    </TabsContent>
  );
}
