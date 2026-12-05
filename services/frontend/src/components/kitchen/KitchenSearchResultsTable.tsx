import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateVn } from "@/src/components/inventory/inventoryHelpers";
import {
  formatDefaultBtpCode,
  formatNvlCode,
  formatShelfLifeDuration,
  normalizeNvlUnit,
  resolveSupplierInfo,
} from "@/src/components/inventory/sub/shelfLifeMetaHelpers";
import { CenteredCell } from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  PrepTemplate,
  Supplier,
} from "@/src/types/restaurant";

export interface KitchenSearchResultsTableProps {
  readonly mode: "RAW" | "PREP";
  readonly rawItems: readonly Ingredient[];
  readonly prepItems: readonly PrepTemplate[];
  readonly suppliers: readonly Supplier[];
  readonly selectedIds: ReadonlySet<string>;
  readonly onInspect: (kind: "RAW" | "PREP", id: string) => void;
  readonly onToggle: (id: string) => void;
}

/** Full-column sticky search results table for Kitchen In tem Date (NVL & BTP). */
export function KitchenSearchResultsTable({
  mode,
  rawItems,
  prepItems,
  suppliers,
  selectedIds,
  onInspect,
  onToggle,
}: KitchenSearchResultsTableProps): React.JSX.Element {
  if (mode === "RAW") {
    return (
      <div className="rounded-lg border [&_[data-slot=table-container]]:[scrollbar-width:thin] [&_[data-slot=table-container]]:[scrollbar-color:rgba(0,0,0,0.2)_transparent] [&_[data-slot=table-container]::-webkit-scrollbar]:h-1.5 [&_[data-slot=table-container]::-webkit-scrollbar-track]:bg-transparent [&_[data-slot=table-container]::-webkit-scrollbar-thumb]:rounded-full [&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/20 hover:[&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/35 [&_[data-slot=table-container]::-webkit-scrollbar-button]:hidden">
        <Table className="min-w-[1340px] border-separate border-spacing-0">
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-20 w-[145px] min-w-[145px] whitespace-nowrap border-b border-r bg-muted/95 px-4 py-3.5 text-sm font-semibold backdrop-blur-xs">
                Mã NVL
              </TableHead>
              <TableHead className="sticky left-[145px] z-20 w-[230px] min-w-[230px] whitespace-nowrap border-b border-r bg-muted/95 px-4 py-3.5 text-sm font-semibold shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xs">
                Nguyên vật liệu
              </TableHead>
              <TableHead className="min-w-[110px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-center text-sm font-semibold">
                Đơn vị
              </TableHead>
              <TableHead className="min-w-[150px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
                Mã NCC
              </TableHead>
              <TableHead className="min-w-[220px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
                Tên NCC
              </TableHead>
              <TableHead className="min-w-[150px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
                HSD gốc NCC
              </TableHead>
              <TableHead className="min-w-[155px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
                <CenteredCell>Chuẩn sau khui</CenteredCell>
              </TableHead>
              <TableHead className="min-w-[170px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
                <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
              </TableHead>
              <TableHead className="sticky right-0 z-20 w-[105px] min-w-[105px] whitespace-nowrap border-b border-l bg-muted/95 px-4 py-3.5 text-sm font-semibold shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xs">
                <CenteredCell>Chọn in</CenteredCell>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rawItems.map((ing) => {
              const checked = selectedIds.has(ing.id);
              const supplier = resolveSupplierInfo(ing, suppliers);
              return (
                <TableRow
                  key={ing.id}
                  className="group cursor-pointer hover:bg-muted/30"
                  onClick={() => onInspect("RAW", ing.id)}
                >
                  <TableCell className="sticky left-0 z-10 whitespace-nowrap border-b border-r bg-card px-4 py-3.5 font-mono text-[15px] font-medium group-hover:bg-muted/30">
                    {formatNvlCode(ing.id)}
                  </TableCell>
                  <TableCell className="sticky left-[145px] z-10 whitespace-nowrap border-b border-r bg-card px-4 py-3.5 text-[15px] font-semibold shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] group-hover:bg-muted/30">
                    {ing.name}
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5 text-center">
                    <Badge
                      variant="outline"
                      className="px-2.5 py-0.5 font-mono text-sm"
                    >
                      {normalizeNvlUnit(ing.unit)}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5 font-mono text-[15px]">
                    {supplier.code}
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5 text-[15px]">
                    {supplier.name}
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5 text-[15px] tabular-nums">
                    {ing.primaryExpiryDate
                      ? formatDateVn(ing.primaryExpiryDate)
                      : "Chưa cập nhật"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5">
                    <CenteredCell>
                      <Badge variant="outline" className="px-2.5 py-0.5 text-sm">
                        {formatShelfLifeDuration(ing.openedShelfLifeHours ?? 48)}
                      </Badge>
                    </CenteredCell>
                  </TableCell>
                  <TableCell className="whitespace-nowrap border-b px-4 py-3.5 text-[15px]">
                    <CenteredCell>
                      {ing.storageCondition || "0–5°C"}
                    </CenteredCell>
                  </TableCell>
                  <TableCell
                    className="sticky right-0 z-10 whitespace-nowrap border-b border-l bg-card px-4 py-3.5 shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.06)] group-hover:bg-muted/30"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CenteredCell>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Chọn in ${ing.name}`}
                        onClick={() => onToggle(ing.id)}
                        className={
                          "inline-flex size-5 items-center justify-center rounded border transition-colors cursor-pointer " +
                          (checked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-background hover:border-foreground/50")
                        }
                      >
                        {checked ? <Check className="size-3.5" /> : null}
                      </button>
                    </CenteredCell>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="rounded-lg border [&_[data-slot=table-container]]:[scrollbar-width:thin] [&_[data-slot=table-container]]:[scrollbar-color:rgba(0,0,0,0.2)_transparent] [&_[data-slot=table-container]::-webkit-scrollbar]:h-1.5 [&_[data-slot=table-container]::-webkit-scrollbar-track]:bg-transparent [&_[data-slot=table-container]::-webkit-scrollbar-thumb]:rounded-full [&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/20 hover:[&_[data-slot=table-container]::-webkit-scrollbar-thumb]:bg-foreground/35 [&_[data-slot=table-container]::-webkit-scrollbar-button]:hidden">
      <Table className="min-w-[880px] border-separate border-spacing-0">
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 z-20 w-[150px] min-w-[150px] whitespace-nowrap border-b border-r bg-muted/95 px-4 py-3.5 text-sm font-semibold backdrop-blur-xs">
              Mã BTP
            </TableHead>
            <TableHead className="sticky left-[150px] z-20 w-[260px] min-w-[260px] whitespace-nowrap border-b border-r bg-muted/95 px-4 py-3.5 text-sm font-semibold shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xs">
              Bán thành phẩm
            </TableHead>
            <TableHead className="min-w-[190px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
              <CenteredCell>HSD chuẩn sau sơ chế</CenteredCell>
            </TableHead>
            <TableHead className="min-w-[175px] whitespace-nowrap border-b bg-muted/50 px-4 py-3.5 text-sm font-semibold">
              <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
            </TableHead>
            <TableHead className="sticky right-0 z-20 w-[105px] min-w-[105px] whitespace-nowrap border-b border-l bg-muted/95 px-4 py-3.5 text-sm font-semibold shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xs">
              <CenteredCell>Chọn in</CenteredCell>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {prepItems.map((tpl) => {
            const checked = selectedIds.has(tpl.id);
            return (
              <TableRow
                key={tpl.id}
                className="group cursor-pointer hover:bg-muted/30"
                onClick={() => onInspect("PREP", tpl.id)}
              >
                <TableCell className="sticky left-0 z-10 whitespace-nowrap border-b border-r bg-card px-4 py-3.5 font-mono text-[15px] font-medium group-hover:bg-muted/30">
                  {tpl.code?.trim() || formatDefaultBtpCode(tpl.id)}
                </TableCell>
                <TableCell className="sticky left-[150px] z-10 whitespace-nowrap border-b border-r bg-card px-4 py-3.5 text-[15px] font-semibold shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] group-hover:bg-muted/30">
                  {tpl.name}
                </TableCell>
                <TableCell className="whitespace-nowrap border-b px-4 py-3.5">
                  <CenteredCell>
                    <Badge variant="secondary" className="px-2.5 py-0.5 text-sm">
                      {formatShelfLifeDuration(tpl.prepShelfLifeHours)}
                    </Badge>
                  </CenteredCell>
                </TableCell>
                <TableCell className="whitespace-nowrap border-b px-4 py-3.5 text-[15px]">
                  <CenteredCell>
                    {tpl.storageCondition || "0–5°C"}
                  </CenteredCell>
                </TableCell>
                <TableCell
                  className="sticky right-0 z-10 whitespace-nowrap border-b border-l bg-card px-4 py-3.5 shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.06)] group-hover:bg-muted/30"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CenteredCell>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Chọn in ${tpl.name}`}
                      onClick={() => onToggle(tpl.id)}
                      className={
                        "inline-flex size-5 items-center justify-center rounded border transition-colors cursor-pointer " +
                        (checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background hover:border-foreground/50")
                      }
                    >
                      {checked ? <Check className="size-3.5" /> : null}
                    </button>
                  </CenteredCell>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
