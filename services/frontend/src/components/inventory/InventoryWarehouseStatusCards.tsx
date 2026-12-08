/** Per-warehouse stock status cards and expandable inventory breakdown tables. */

import { useState } from "react";
import { ChevronDown, ChevronUp, Warehouse as WarehouseIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  StockTransferRecord,
  WarehouseStockItem,
} from "@/src/types/restaurant";

interface WarehouseCardItem {
  /** Warehouse identifier. */
  readonly id: string;
  /** Warehouse display name. */
  readonly name: string;
  /** Warehouse tier: MAIN or ZONE. */
  readonly warehouseType: "MAIN" | "ZONE";
  /** Storage condition label. */
  readonly storageType: string;
  /** Optional location description. */
  readonly location?: string | null;
}

/** Summarizes warehouse stock health as a status badge. */
function renderHealthBadge(
  items: readonly WarehouseStockItem[],
): React.JSX.Element {
  if (items.length === 0) {
    return <Badge variant="outline">Chưa có tồn kho</Badge>;
  }
  const depletedCount = items.filter((s) => s.availableQuantity <= 0).length;
  if (depletedCount > 0) {
    return (
      <Badge variant="destructive">
        Hết nguyên liệu ({depletedCount})
      </Badge>
    );
  }
  const lowCount = items.filter(
    (s) => s.availableQuantity > 0 && s.availableQuantity <= s.minThreshold,
  ).length;
  if (lowCount > 0) {
    return <Badge variant="secondary">Sắp hết ({lowCount})</Badge>;
  }
  return <Badge variant="default">Đủ hàng ({items.length} NVL)</Badge>;
}

/** Renders per-item stock status badge for one warehouse row. */
function renderRowBadge(item: WarehouseStockItem): React.JSX.Element {
  if (item.availableQuantity <= 0) {
    return <Badge variant="destructive">Hết hàng</Badge>;
  }
  if (item.availableQuantity <= item.minThreshold) {
    return <Badge variant="secondary">Sắp hết</Badge>;
  }
  return <Badge variant="default">Đủ hàng</Badge>;
}

/**
 * Displays live stock health summary cards and expandable ingredient balances
 * separated across Kho Chính (MAIN) and Kho Bếp / Bar (ZONE).
 */
export function InventoryWarehouseStatusCards({
  warehouses,
  warehouseStocks,
  stockTransfers,
}: {
  /** Branch warehouses (MAIN and ZONE). */
  readonly warehouses: readonly WarehouseCardItem[];
  /** Per-warehouse stock rows loaded for the active branch. */
  readonly warehouseStocks: readonly WarehouseStockItem[];
  /** Active branch stock transfers to surface pending picking/delivery counts. */
  readonly stockTransfers: readonly StockTransferRecord[];
}): React.JSX.Element | null {
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  if (warehouses.length === 0) {
    return null;
  }

  const stocksByWarehouse = new Map<string, WarehouseStockItem[]>();
  for (const row of warehouseStocks) {
    const existing = stocksByWarehouse.get(row.warehouseId) ?? [];
    existing.push(row);
    stocksByWarehouse.set(row.warehouseId, existing);
  }

  const toggleExpand = (warehouseId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(warehouseId)) {
        next.delete(warehouseId);
      } else {
        next.add(warehouseId);
      }
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="text-muted-foreground text-lg font-semibold">
        Tình trạng tồn kho theo từng kho (MAIN &amp; ZONE)
      </h3>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {warehouses.map((wh) => {
          const items = stocksByWarehouse.get(wh.id) ?? [];
          const pendingOut = stockTransfers.filter(
            (t) =>
              t.sourceWarehouseId === wh.id &&
              (t.status === "DRAFT" || t.status === "IN_TRANSIT"),
          ).length;
          const pendingIn = stockTransfers.filter(
            (t) =>
              t.destWarehouseId === wh.id &&
              (t.status === "DRAFT" || t.status === "IN_TRANSIT"),
          ).length;
          const isOpen = expandedIds.has(wh.id);

          return (
            <div key={wh.id} className="bg-card rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <WarehouseIcon className="text-muted-foreground size-4" />
                    <span className="truncate font-semibold">{wh.name}</span>
                    <Badge variant="outline">
                      {wh.warehouseType === "MAIN" ? "Kho Chính" : "Kho Khu Vực"}
                    </Badge>
                    {renderHealthBadge(items)}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {wh.storageType}
                    {wh.location ? ` · ${wh.location}` : ""} · {items.length}{" "}
                    mặt hàng
                    {pendingOut > 0
                      ? ` · ${pendingOut} phiếu chờ xuất`
                      : ""}
                    {pendingIn > 0
                      ? ` · ${pendingIn} phiếu chờ nhập`
                      : ""}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleExpand(wh.id)}
                >
                  {isOpen ? (
                    <>
                      <ChevronUp className="mr-1 size-4" />
                      Thu gọn
                    </>
                  ) : (
                    <>
                      <ChevronDown className="mr-1 size-4" />
                      Chi tiết ({items.length})
                    </>
                  )}
                </Button>
              </div>

              {isOpen ? (
                <div className="mt-3 overflow-x-auto rounded-lg border">
                  {items.length === 0 ? (
                    <p className="text-muted-foreground p-3 text-xs">
                      Kho hiện chưa có nguyên liệu nào.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mã SKU nhà hàng</TableHead>
                          <TableHead>Nguyên liệu</TableHead>
                          <TableHead className="text-right">Vật lý</TableHead>
                          <TableHead className="text-right">Đang giữ</TableHead>
                          <TableHead className="text-right">Khả dụng</TableHead>
                          <TableHead className="text-right">
                            Tình trạng
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item) => (
                          <TableRow key={`${item.warehouseId}-${item.ingredientId}`}>
                            <TableCell className="text-muted-foreground font-mono text-xs">
                              {item.sku || "—"}
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {item.ingredientName} ({item.unit})
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {item.quantityOnHand}
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {item.reservedQuantity}
                            </TableCell>
                            <TableCell className="text-right text-xs font-semibold tabular-nums">
                              {item.availableQuantity}
                            </TableCell>
                            <TableCell className="text-right">
                              {renderRowBadge(item)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
