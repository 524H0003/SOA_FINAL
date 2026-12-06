import { Download } from "lucide-react";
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
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  MenuItem,
  OrderRecord,
  PurchaseOrder,
} from "@/src/types/restaurant";

import {
  buildMonthlyCogsMatrix,
  toLocalYmd,
} from "@/src/components/reports/reportMatrixHelpers";
import { InventoryDailyExportMatrixTable } from "@/src/components/inventory/InventoryDailyExportMatrixTable";
import type { MonthlyCogsMatrix } from "@/src/components/reports/reportMatrixHelpers";

/** Downloads the simplified Inventory COGS matrix as UTF-8 BOM CSV for Excel. */
function downloadInventoryMatrixCsv(matrix: MonthlyCogsMatrix): void {
  const dayHeaders = matrix.dailyTotals.flatMap((d) => [
    `${d.shortDate} - Xuất`,
    `${d.shortDate} - Cost`,
  ]);

  const header = [
    "Món ăn",
    "Nhóm món",
    "ĐVT",
    "Tổng xuất",
    "Tổng giá vốn",
    ...dayHeaders,
  ];

  const lines = matrix.rows.map((r) => [
    `"${r.name.replace(/"/g, '""')}"`,
    `"${r.category.replace(/"/g, '""')}"`,
    r.unitLabel,
    String(r.totalQty),
    r.totalCost === null ? "" : String(r.totalCost),
    ...r.days.flatMap((c) => [
      String(c.qty),
      c.cost === null ? "" : String(c.cost),
    ]),
  ]);

  const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `xuat-ban-theo-ngay-${matrix.fromDate}-den-${matrix.toDate}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Props for Daily Export & COGS Matrix section in Inventory. */
export interface InventoryDailyExportSectionProps {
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
 * Daily Export & COGS Matrix tab for Inventory:
 *
 * - Date range filter (`Từ ngày` - `Đến ngày`) using DatePickerField.
 * - Submit-based SearchField (click Tìm kiếm or press Enter).
 * - Parent container scrolls vertically; right child pane scrolls horizontally.
 * - CSV export with UTF-8 BOM for Vietnamese Excel compatibility.
 */
export function InventoryDailyExportSection({
  activeBranchId,
  menuItems,
  ingredients,
  purchaseOrders,
  orders,
}: InventoryDailyExportSectionProps): React.JSX.Element {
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

  const handleExport = () => {
    if (matrix.rows.length === 0) {
      return;
    }
    downloadInventoryMatrixCsv(matrix);
  };

  return (
    <TabsContent value="daily-export">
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
                  Xuất bán theo ngày &amp; Ma trận Cost
                </CardTitle>
                <CardDescription>
                  Hiển thị dữ liệu xuất bán thực tế và chi phí nguyên liệu
                  (COGS) theo từng món, từng ngày. {matrix.dayCount} ngày trong
                  kỳ lọc. Cuộn dọc ở khung ngoài và kéo ngang ở cụm ngày bên
                  phải.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={handleExport}
                disabled={matrix.rows.length === 0}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Xuất CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="md:col-span-2">
                <label className="text-foreground mb-1 block text-sm font-medium">
                  Từ ngày
                </label>
                <DatePickerField
                  value={fromDate}
                  onChange={setFromDate}
                  placeholder="Chọn ngày bắt đầu"
                  invalid={invalidRange}
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-foreground mb-1 block text-sm font-medium">
                  Đến ngày
                </label>
                <DatePickerField
                  value={toDate}
                  onChange={setToDate}
                  placeholder="Chọn ngày kết thúc"
                  invalid={invalidRange}
                />
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Select
                value={selectedCategory}
                onValueChange={(v) => v !== null && setSelectedCategory(v)}
              >
                <SelectTrigger className="w-full sm:w-[220px]">
                  <SelectValue>
                    {selectedCategory === "ALL"
                      ? "Tất cả danh mục"
                      : selectedCategory}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả danh mục</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <SearchField
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Tìm món ăn..."
                fullWidth
              />
            </div>
            {invalidRange && (
              <div className="text-destructive mt-3 text-sm">
                Ngày bắt đầu không được sau ngày kết thúc.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="max-h-[calc(100vh-320px)] overflow-y-auto">
              <InventoryDailyExportMatrixTable matrix={matrix} />
            </div>
          </CardContent>
        </Card>
      </Stack>
    </TabsContent>
  );
}
