/** Unified warehouse dropdown selector showing stock for Kho Chính, Bếp, Bar. */

import { useState } from "react";
import { Warehouse as WarehouseIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
      <Badge variant="destructive">Hết nguyên liệu ({depletedCount})</Badge>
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
 * Replaces split zone cards with a unified dropdown selector to inspect
 * stock levels in Kho Chính, Kho Bếp, or Kho Bar cleanly.
 */
export function InventoryWarehouseStatusCards({
  warehouses,
  warehouseStocks,
  stockTransfers,
}: {
  /** Branch warehouses (Kho Chính, Bếp, Bar). */
  readonly warehouses: readonly WarehouseCardItem[];
  /** Per-warehouse stock rows loaded for the active branch. */
  readonly warehouseStocks: readonly WarehouseStockItem[];
  /** Active branch stock transfers for pending picking/delivery info. */
  readonly stockTransfers: readonly StockTransferRecord[];
}): React.JSX.Element | null {
  const [selectedId, setSelectedId] = useState<string>("");

  if (warehouses.length === 0) {
    return null;
  }

  const defaultWh =
    warehouses.find((w) => w.warehouseType === "MAIN") ?? warehouses[0];
  const activeWh =
    warehouses.find((w) => w.id === selectedId) ?? defaultWh;
  const items = warehouseStocks.filter((s) => s.warehouseId === activeWh.id);
  const pendingOut = stockTransfers.filter(
    (t) =>
      t.sourceWarehouseId === activeWh.id &&
      (t.status === "DRAFT" || t.status === "IN_TRANSIT"),
  ).length;
  const pendingIn = stockTransfers.filter(
    (t) =>
      t.destWarehouseId === activeWh.id &&
      (t.status === "DRAFT" || t.status === "IN_TRANSIT"),
  ).length;

  return (
    <div className="bg-card space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <WarehouseIcon className="text-muted-foreground size-4" />
            <span className="font-semibold">
              Xem tồn kho theo kho (Kho Chính / Bếp / Bar)
            </span>
            {renderHealthBadge(items)}
          </div>
          <p className="text-muted-foreground text-xs">
            {activeWh.name} · {activeWh.storageType}
            {activeWh.location ? ` · ${activeWh.location}` : ""} ·{" "}
            {items.length} mặt hàng
            {pendingOut > 0 ? ` · ${pendingOut} phiếu chờ xuất` : ""}
            {pendingIn > 0 ? ` · ${pendingIn} phiếu chờ nhập` : ""}
          </p>
        </div>

        <div className="min-w-[240px]">
          <Select
            value={activeWh.id}
            onValueChange={(val) => {
              if (val !== null) {
                setSelectedId(val);
              }
            }}
          >
            <SelectTrigger aria-label="Chọn kho cần xem">
              <SelectValue>{activeWh.name}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {warehouses.map((wh) => (
                <SelectItem key={wh.id} value={wh.id}>
                  {wh.name} (
                  {wh.warehouseType === "MAIN" ? "Kho Chính" : "Bếp / Bar"})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        {items.length === 0 ? (
          <p className="text-muted-foreground p-3 text-xs">
            {activeWh.name} hiện chưa có nguyên liệu nào.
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
                <TableHead className="text-right">Tình trạng</TableHead>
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
    </div>
  );
}
