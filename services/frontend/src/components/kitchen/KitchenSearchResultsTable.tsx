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

/**
 * Props for KitchenSearchResultsTable component.
 */
export interface KitchenSearchResultsTableProps {
  readonly mode: "RAW" | "PREP";
  readonly rawItems: readonly Ingredient[];
  readonly prepItems: readonly PrepTemplate[];
  readonly suppliers: readonly Supplier[];
  readonly selectedIds: ReadonlySet<string>;
  readonly onInspect: (kind: "RAW" | "PREP", id: string) => void;
  readonly onToggle: (id: string) => void;
}

/**
 * Full-column sticky search results table for Kitchen Item Date (NVL & BTP).
 * @param props - The component props.
 * @returns A React element rendering the search results table.
 */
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
        <Table className="min-w-[1340px] border-separate border-spacing-0">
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
                  "bg-muted/95 sticky right-0 z-20 w-[105px] min-w-[105px] " +
                  "border-b border-l px-4 py-3.5 text-sm font-semibold " +
                  "whitespace-nowrap shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)] " +
                  "backdrop-blur-xs"
                }
              >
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
                  className="group hover:bg-muted/30 cursor-pointer"
                  onClick={() => onInspect("RAW", ing.id)}
                >
                  <TableCell
                    className={
                      "bg-card group-hover:bg-muted/30 sticky left-0 z-10 " +
                      "border-r border-b px-4 py-3.5 font-mono text-[15px] " +
                      "font-medium whitespace-nowrap"
                    }
                  >
                    {formatNvlCode(ing.id)}
                  </TableCell>
                  <TableCell
                    className={
                      "bg-card group-hover:bg-muted/30 sticky left-[145px] " +
                      "z-10 border-r border-b px-4 py-3.5 text-[15px] " +
                      "font-semibold whitespace-nowrap " +
                      "shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]"
                    }
                  >
                    {ing.name}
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
                      {normalizeNvlUnit(ing.unit)}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 font-mono text-[15px] " +
                      "whitespace-nowrap"
                    }
                  >
                    {supplier.code}
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                    }
                  >
                    {supplier.name}
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 text-[15px] whitespace-nowrap " +
                      "tabular-nums"
                    }
                  >
                    {ing.primaryExpiryDate
                      ? formatDateVn(ing.primaryExpiryDate)
                      : "Chưa cập nhật"}
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 whitespace-nowrap"
                    }
                  >
                    <CenteredCell>
                      <Badge
                        variant="outline"
                        className="px-2.5 py-0.5 text-sm"
                      >
                        {formatShelfLifeDuration(
                          ing.openedShelfLifeHours ?? 48,
                        )}
                      </Badge>
                    </CenteredCell>
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                    }
                  >
                    <CenteredCell>
                      {ing.storageCondition || "0–5°C"}
                    </CenteredCell>
                  </TableCell>
                  <TableCell
                    className={
                      "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                    }
                  >
                    <CenteredCell>
                      {ing.updatedAt
                        ? formatDateVn(ing.updatedAt.slice(0, 10))
                        : "Chưa cập nhật"}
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
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Chọn in ${ing.name}`}
                        onClick={() => onToggle(ing.id)}
                        className={
                          "inline-flex size-5 cursor-pointer items-center " +
                          "justify-center rounded border transition-colors " +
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
      <Table className="min-w-[880px] border-separate border-spacing-0">
        <TableHeader>
          <TableRow>
            <TableHead
              className={
                "bg-muted/95 sticky left-0 z-20 w-[150px] min-w-[150px] " +
                "border-r border-b px-4 py-3.5 text-sm font-semibold " +
                "whitespace-nowrap backdrop-blur-xs"
              }
            >
              Mã BTP
            </TableHead>
            <TableHead
              className={
                "bg-muted/95 sticky left-[150px] z-20 w-[260px] min-w-[260px] " +
                "border-r border-b px-4 py-3.5 text-sm font-semibold " +
                "whitespace-nowrap shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)] " +
                "backdrop-blur-xs"
              }
            >
              Bán thành phẩm
            </TableHead>
            <TableHead
              className={
                "bg-muted/50 min-w-[190px] border-b px-4 py-3.5 " +
                "text-sm font-semibold whitespace-nowrap"
              }
            >
              <CenteredCell>HSD chuẩn sau sơ chế</CenteredCell>
            </TableHead>
            <TableHead
              className={
                "bg-muted/50 min-w-[175px] border-b px-4 py-3.5 " +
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
                "bg-muted/95 sticky right-0 z-20 w-[105px] min-w-[105px] " +
                "border-b border-l px-4 py-3.5 text-sm font-semibold " +
                "whitespace-nowrap shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)] " +
                "backdrop-blur-xs"
              }
            >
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
                className="group hover:bg-muted/30 cursor-pointer"
                onClick={() => onInspect("PREP", tpl.id)}
              >
                <TableCell
                  className={
                    "bg-card group-hover:bg-muted/30 sticky left-0 z-10 " +
                    "border-r border-b px-4 py-3.5 font-mono text-[15px] " +
                    "font-medium whitespace-nowrap"
                  }
                >
                  {tpl.code?.trim() || formatDefaultBtpCode(tpl.id)}
                </TableCell>
                <TableCell
                  className={
                    "bg-card group-hover:bg-muted/30 sticky left-[150px] " +
                    "z-10 border-r border-b px-4 py-3.5 text-[15px] " +
                    "font-semibold whitespace-nowrap " +
                    "shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]"
                  }
                >
                  {tpl.name}
                </TableCell>
                <TableCell
                  className={
                    "border-b px-4 py-3.5 whitespace-nowrap"
                  }
                >
                  <CenteredCell>
                    <Badge
                      variant="secondary"
                      className="px-2.5 py-0.5 text-sm"
                    >
                      {formatShelfLifeDuration(tpl.prepShelfLifeHours)}
                    </Badge>
                  </CenteredCell>
                </TableCell>
                <TableCell
                  className={
                    "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                  }
                >
                  <CenteredCell>{tpl.storageCondition || "0–5°C"}</CenteredCell>
                </TableCell>
                <TableCell
                  className={
                    "border-b px-4 py-3.5 text-[15px] whitespace-nowrap"
                  }
                >
                  <CenteredCell>
                    {tpl.updatedAt
                      ? formatDateVn(tpl.updatedAt.slice(0, 10))
                      : "Chưa cập nhật"}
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
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Chọn in ${tpl.name}`}
                      onClick={() => onToggle(tpl.id)}
                      className={
                        "inline-flex size-5 cursor-pointer items-center " +
                        "justify-center rounded border transition-colors " +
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
