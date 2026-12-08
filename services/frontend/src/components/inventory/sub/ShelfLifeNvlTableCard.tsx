import { Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CenteredCell,
  PaginationBar,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";

import { formatDateVn } from "../inventoryHelpers";
import { formatShelfLifeDuration } from "./shelfLifeMetaHelpers";

/**
 * Represents an enriched NVL row with ingredient and display data.
 */
export interface EnrichedNvlRow {
  readonly ing: Ingredient;
  readonly nvlCode: string;
  readonly unitLabel: "PAK" | "KG";
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly isActive: boolean;
}

/**
 * Props for the ShelfLifeNvlTableCard component.
 */
export interface ShelfLifeNvlTableCardProps {
  readonly draftQuery: string;
  readonly onDraftQueryChange: (val: string) => void;
  readonly draftUnit: "ALL" | "PAK" | "KG";
  readonly onDraftUnitChange: (val: "ALL" | "PAK" | "KG") => void;
  readonly draftStatus: "ALL" | "ON" | "OFF";
  readonly onDraftStatusChange: (val: "ALL" | "ON" | "OFF") => void;
  readonly onSubmitSearch: (e?: React.FormEvent) => void;
  readonly rows: readonly EnrichedNvlRow[];
  readonly currentPage: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
  readonly onSelectRow: (ing: Ingredient) => void;
}

/**
 * NVL shelf-life standards table with sticky columns, right-aligned search &
 * pagination.
 */
export function ShelfLifeNvlTableCard({
  draftQuery,
  onDraftQueryChange,
  draftUnit,
  onDraftUnitChange,
  draftStatus,
  onDraftStatusChange,
  onSubmitSearch,
  rows,
  currentPage,
  totalPages,
  onPageChange,
  onSelectRow,
}: ShelfLifeNvlTableCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <CardTitle>HSD gốc (NCC) &amp; Quy chuẩn sau khui (NVL)</CardTitle>

        <form
          onSubmit={onSubmitSearch}
          className="flex flex-wrap items-center justify-end gap-2"
        >
          <div className="relative w-64 sm:w-72">
            <Search
              className={
                "text-muted-foreground pointer-events-none absolute " +
                "top-1/2 left-3 size-4 -translate-y-1/2"
              }
            />
            <Input
              value={draftQuery}
              onChange={(e) => onDraftQueryChange(e.target.value)}
              placeholder="Tìm mã NVL, tên NVL, NCC..."
              className="pl-9"
            />
          </div>

          <Button type="submit">Tìm kiếm</Button>

          <div className="w-36 shrink-0">
            <Select
              value={draftUnit}
              onValueChange={(v) => {
                if (v === "ALL" || v === "PAK" || v === "KG") {
                  onDraftUnitChange(v);
                }
              }}
            >
              <SelectTrigger aria-label="Lọc đơn vị">
                <SelectValue>
                  {draftUnit === "ALL"
                    ? "Đơn vị: Tất cả"
                    : `Đơn vị: ${draftUnit}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả đơn vị</SelectItem>
                <SelectItem value="PAK">PAK</SelectItem>
                <SelectItem value="KG">KG</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-40 shrink-0">
            <Select
              value={draftStatus}
              onValueChange={(v) => {
                if (v === "ALL" || v === "ON" || v === "OFF") {
                  onDraftStatusChange(v);
                }
              }}
            >
              <SelectTrigger aria-label="Lọc trạng thái">
                <SelectValue>
                  {draftStatus === "ALL"
                    ? "Trạng thái: Tất cả"
                    : `Trạng thái: ${draftStatus}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="ON">ON</SelectItem>
                <SelectItem value="OFF">OFF</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          className={
            "[&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/20 " +
            "hover:[&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/35 " +
            "rounded-lg border " +
            "[&_[data-slot=table-container]]:[scrollbar-width:thin] " +
            "[&_[data-slot=table-container]]:[scrollbar-color:rgba(0,0,0,0.2)_transparent] " +
            "[&_[data-slot=table-container]::-webkit-scrollbar]:h-1.5 " +
            "[&_[data-slot=table-container]::-webkit-scrollbar-button]:hidden " +
            "[&_[data-slot=table-container]::-webkit-scrollbar-thumb]:rounded-full " +
            "[&_[data-slot=table-container]::-webkit-scrollbar-track]:bg-transparent"
          }
        >
          <Table className="min-w-[1460px] border-separate border-spacing-0">
            <TableHeader>
              <TableRow>
                <TableHead
                  className={
                    "bg-muted/95 sticky left-0 z-20 w-[145px] min-w-[145px] " +
                    "border-r border-b px-4 py-3.5 text-sm font-semibold " +
                    "whitespace-nowrap backdrop-blur-xs"
                  }
                >
                  Mã NVL
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/95 sticky left-[145px] z-20 w-[230px] min-w-[230px] " +
                    "border-r border-b px-4 py-3.5 text-sm font-semibold " +
                    "whitespace-nowrap shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] " +
                    "backdrop-blur-xs"
                  }
                >
                  Nguyên vật liệu
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[110px] border-b px-4 py-3.5 " +
                    "text-center text-sm font-semibold whitespace-nowrap"
                  }
                >
                  Đơn vị
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[150px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  Mã NCC
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[220px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  Tên NCC
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[150px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  HSD gốc NCC
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[155px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  <CenteredCell>Chuẩn sau khui</CenteredCell>
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[170px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[145px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  <CenteredCell>Ngày điều chỉnh</CenteredCell>
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/50 min-w-[120px] border-b px-4 py-3.5 " +
                    "text-sm font-semibold whitespace-nowrap"
                  }
                >
                  <CenteredCell>Trạng thái</CenteredCell>
                </TableHead>
                <TableHead
                  className={
                    "bg-muted/95 sticky right-0 z-20 w-[115px] min-w-[115px] " +
                    "border-b border-l px-4 py-3.5 text-sm font-semibold " +
                    "whitespace-nowrap shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)] " +
                    "backdrop-blur-xs"
                  }
                >
                  <CenteredCell>Thao tác</CenteredCell>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="text-muted-foreground py-10 text-center text-[15px]"
                  >
                    Không tìm thấy nguyên vật liệu phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.ing.id}
                    className="group hover:bg-muted/30 cursor-pointer"
                    onClick={() => onSelectRow(row.ing)}
                  >
                    <TableCell
                      className={
                        "bg-card text-foreground group-hover:bg-muted/30 " +
                        "sticky left-0 z-10 border-r border-b px-4 py-3.5 " +
                        "font-mono text-[15px] font-medium whitespace-nowrap"
                      }
                    >
                      {row.nvlCode}
                    </TableCell>
                    <TableCell
                      className={
                        "bg-card group-hover:bg-muted/30 sticky left-[145px] " +
                        "z-10 border-r border-b px-4 py-3.5 text-[15px] " +
                        "font-semibold whitespace-nowrap " +
                        "shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]"
                      }
                    >
                      {row.ing.name}
                    </TableCell>
                    <TableCell
                      className={
                        "border-b px-4 py-3.5 text-center whitespace-nowrap"
                      }
                    >
                      <Badge
                        variant="outline"
                        className="px-2.5 py-0.5 font-mono text-sm"
                      >
                        {row.unitLabel}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={
                        "border-b px-4 py-3.5 font-mono text-[15px] " +
                        "whitespace-nowrap"
                      }
                    >
                      {row.supplierCode}
                    </TableCell>
                    <TableCell
                      className={
                        "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                      }
                    >
                      {row.supplierName}
                    </TableCell>
                    <TableCell
                      className={
                        "border-b px-4 py-3.5 text-[15px] whitespace-nowrap " +
                        "tabular-nums"
                      }
                    >
                      {row.ing.primaryExpiryDate
                        ? formatDateVn(row.ing.primaryExpiryDate)
                        : "Chưa cập nhật"}
                    </TableCell>
                    <TableCell className="border-b px-4 py-3.5 whitespace-nowrap">
                      <CenteredCell>
                        <Badge
                          variant="outline"
                          className="px-2.5 py-0.5 text-sm"
                        >
                          {formatShelfLifeDuration(
                            row.ing.openedShelfLifeHours ?? 48,
                          )}
                        </Badge>
                      </CenteredCell>
                    </TableCell>
                    <TableCell className="border-b px-4 py-3.5 text-[15px] whitespace-nowrap">
                      <CenteredCell>
                        {row.ing.storageCondition || "0–5°C"}
                      </CenteredCell>
                    </TableCell>
                    <TableCell className="border-b px-4 py-3.5 text-[15px] whitespace-nowrap">
                      <CenteredCell>
                        {row.ing.updatedAt
                          ? formatDateVn(row.ing.updatedAt.slice(0, 10))
                          : "Chưa cập nhật"}
                      </CenteredCell>
                    </TableCell>
                    <TableCell className="border-b px-4 py-3.5 whitespace-nowrap">
                      <CenteredCell>
                        <Badge
                          variant={row.isActive ? "default" : "secondary"}
                          className="px-2.5 py-0.5 text-sm"
                        >
                          {row.isActive ? "ON" : "OFF"}
                        </Badge>
                      </CenteredCell>
                    </TableCell>
                    <TableCell
                      className={
                        "bg-card group-hover:bg-muted/30 sticky right-0 z-10 " +
                        "border-b border-l px-4 py-3.5 whitespace-nowrap " +
                        "shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.06)]"
                      }
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CenteredCell>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-sm"
                          onClick={() => onSelectRow(row.ing)}
                        >
                          Chi tiết
                        </Button>
                      </CenteredCell>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </CardContent>
    </Card>
  );
}
