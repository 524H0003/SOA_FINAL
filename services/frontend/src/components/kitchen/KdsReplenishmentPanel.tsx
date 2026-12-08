/** KDS ZONE replenishment alert, request table dialog, and receive confirmation. */

import { AlertTriangle, CheckCircle2, ClipboardList, Truck } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { InlineRow, MutedText, Stack, SurfaceBox } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import type {
  DailyStockAvailabilityRecord,
  Ingredient,
  MenuItem,
  StockTransferRecord,
  Warehouse,
  WarehouseStockItem,
} from "@/src/types/restaurant";

/** Props for the KDS zone replenishment warning & handshake panel. */
export interface KdsReplenishmentPanelProps {
  /** Branch warehouses (MAIN + ZONE). */
  readonly warehouses: readonly Warehouse[];
  /** Per-warehouse stock rows for active branch. */
  readonly warehouseStocks: readonly WarehouseStockItem[];
  /** Shift dish availability synced across ZONE & MAIN. */
  readonly dailyAvailability: readonly DailyStockAvailabilityRecord[];
  /** Active stock transfers moving MAIN -> ZONE. */
  readonly stockTransfers: readonly StockTransferRecord[];
  /** Branch ingredient catalog for names, units, and thresholds. */
  readonly ingredients: readonly Ingredient[];
  /** Menu items to map dish names in alert messages. */
  readonly menuItems: readonly MenuItem[];
  /** Read-only monitor mode disables mutations. */
  readonly readOnly: boolean;
  /** Callback to reload RestaurantState after creating or receiving a transfer. */
  readonly onRefresh: () => void;
}

/** Suggests default transfer quantity based on threshold and available MAIN stock. */
function suggestQty(minThreshold: number, zoneQty: number, mainQty: number): string {
  if (mainQty <= 0) {
    return "0";
  }
  const target = Math.max(1, minThreshold > 0 ? minThreshold - zoneQty : 5);
  const clamped = Math.min(mainQty, Math.max(0.5, target));
  return String(Number(clamped.toFixed(2)));
}

/**
 * KDS panel surfacing depleted/low ZONE ingredients, opening Bảng yêu cầu
 * nguyên liệu (DRAFT request), and confirming IN_TRANSIT deliveries.
 */
export function KdsReplenishmentPanel({
  warehouses,
  warehouseStocks,
  dailyAvailability,
  stockTransfers,
  ingredients,
  menuItems,
  readOnly,
  onRefresh,
}: KdsReplenishmentPanelProps): React.JSX.Element | null {
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [showAllIngredients, setShowAllIngredients] = useState<boolean>(false);
  const [qtyMap, setQtyMap] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [receivingId, setReceivingId] = useState<string | null>(null);

  const mainWh = warehouses.find((w) => w.warehouseType === "MAIN");
  const zoneWarehouses = warehouses.filter((w) => w.warehouseType === "ZONE");
  if (!mainWh || zoneWarehouses.length === 0) {
    return null;
  }

  const activeZoneId =
    zoneWarehouses.some((w) => w.id === selectedZoneId)
      ? selectedZoneId
      : (zoneWarehouses[0]?.id ?? "");

  const zoneIds = new Set(zoneWarehouses.map((w) => w.id));
  const whNameById = new Map(warehouses.map((w) => [w.id, w.name]));
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const menuNameById = new Map(menuItems.map((m) => [m.id, m.name]));

  const mainStockMap = new Map(
    warehouseStocks
      .filter((s) => s.warehouseId === mainWh.id)
      .map((s) => [s.ingredientId, s.availableQuantity]),
  );
  const zoneStockMap = new Map(
    warehouseStocks
      .filter((s) => s.warehouseId === activeZoneId)
      .map((s) => [s.ingredientId, s]),
  );

  const lowOrEmptyZoneRows = warehouseStocks.filter(
    (s) =>
      zoneIds.has(s.warehouseId) &&
      (s.availableQuantity <= 0 ||
        (s.minThreshold > 0 && s.availableQuantity <= s.minThreshold)),
  );
  const depletedDishes = dailyAvailability.filter(
    (d) => !d.isAvailable || d.needsReplenishment,
  );
  const hasZoneAlert = lowOrEmptyZoneRows.length > 0 || depletedDishes.length > 0;

  const draftTransfers = stockTransfers.filter(
    (t) => zoneIds.has(t.destWarehouseId) && t.status === "DRAFT",
  );
  const inTransitTransfers = stockTransfers.filter(
    (t) => zoneIds.has(t.destWarehouseId) && t.status === "IN_TRANSIT",
  );

  /** Builds initial requested quantities for depleted/low ZONE items when dialog opens. */
  function handleOpenModal(): void {
    const next = new Map<string, string>();
    const limitingIds = new Set(
      depletedDishes
        .map((d) => d.limitingIngredientId)
        .filter((id): id is string => Boolean(id)),
    );
    for (const ing of ingredients) {
      const zRow = zoneStockMap.get(ing.id);
      const zQty = zRow?.availableQuantity ?? 0;
      const threshold = zRow?.minThreshold ?? ing.minThreshold;
      const mQty = mainStockMap.get(ing.id) ?? 0;
      const isAlerted =
        limitingIds.has(ing.id) ||
        zQty <= 0 ||
        (threshold > 0 && zQty <= threshold);
      if (isAlerted && mQty > 0) {
        next.set(ing.id, suggestQty(threshold, zQty, mQty));
      }
    }
    setQtyMap(next);
    setModalOpen(true);
  }

  /** Submits a DRAFT transfer request from MAIN warehouse to selected ZONE. */
  async function handleSubmitRequest(): Promise<void> {
    if (!mainWh || !activeZoneId || submitting) {
      return;
    }
    const expiryDate = new Date(Date.now() + 14 * 86400000)
      .toISOString()
      .slice(0, 10);
    const lines = ingredients
      .map((ing) => {
        const raw = Number(qtyMap.get(ing.id) ?? "0");
        const mQty = mainStockMap.get(ing.id) ?? 0;
        if (!Number.isFinite(raw) || raw <= 0) {
          return null;
        }
        return {
          ingredientId: ing.id,
          lotNo: "KDS-REQ",
          expiryDate,
          requestedQty: Math.min(raw, mQty > 0 ? mQty : raw),
          unit: ing.unit,
        };
      })
      .filter((line): line is NonNullable<typeof line> => line !== null);

    if (lines.length === 0) {
      toast.error("Vui lòng nhập số lượng cho ít nhất 1 nguyên liệu cần tiếp.");
      return;
    }

    setSubmitting(true);
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    const seqPart = String(Date.now()).slice(-4);
    const res = await restaurantService.createStockTransfer({
      documentNo: `KDS-${datePart}-${seqPart}`,
      sourceWarehouseId: mainWh.id,
      destWarehouseId: activeZoneId,
      lines,
      notes: "KDS cảnh báo hết nguyên liệu — yêu cầu tiếp từ Kho Chính",
    });
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success("Đã gửi bảng yêu cầu nguyên liệu tới Quản lý kho.");
    setModalOpen(false);
    onRefresh();
  }

  /** Confirms IN_TRANSIT delivery receipt at ZONE and updates dish statuses. */
  async function handleConfirmReceive(transferId: string): Promise<void> {
    if (receivingId) {
      return;
    }
    setReceivingId(transferId);
    const res = await restaurantService.receiveStockTransfer(transferId);
    setReceivingId(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  }

  const candidateIngredients = showAllIngredients
    ? ingredients
    : ingredients.filter((ing) => {
        const zQty = zoneStockMap.get(ing.id)?.availableQuantity ?? 0;
        const th = zoneStockMap.get(ing.id)?.minThreshold ?? ing.minThreshold;
        const isLimiting = depletedDishes.some(
          (d) => d.limitingIngredientId === ing.id,
        );
        return isLimiting || zQty <= 0 || (th > 0 && zQty <= th);
      });

  return (
    <SurfaceBox>
      <Stack gap="sm">
        <InlineRow justify="between">
          <InlineRow gap="sm">
            <strong>Cảnh báo nguyên liệu Kho Khu Vực (Bếp / Bar)</strong>
            {hasZoneAlert ? (
              <Badge variant="destructive">
                <AlertTriangle className="mr-1 size-3.5" />
                {lowOrEmptyZoneRows.length} NVL thiếu/cạn ·{" "}
                {depletedDishes.length} món cần tiếp kho
              </Badge>
            ) : (
              <Badge variant="default">
                <CheckCircle2 className="mr-1 size-3.5" />
                Kho Bếp / Bar đủ nguyên liệu
              </Badge>
            )}
            {draftTransfers.length > 0 ? (
              <Badge variant="secondary">
                {draftTransfers.length} phiếu chờ Quản lý lấy từ Kho Chính
              </Badge>
            ) : null}
          </InlineRow>

          {!readOnly ? (
            <Button
              size="sm"
              variant={hasZoneAlert ? "default" : "outline"}
              onClick={handleOpenModal}
            >
              <ClipboardList className="mr-1.5 size-4" />
              Bảng yêu cầu nguyên liệu
            </Button>
          ) : null}
        </InlineRow>

        {depletedDishes.length > 0 ? (
          <MutedText>
            Món bị ảnh hưởng tại Bếp/Bar:{" "}
            {depletedDishes
              .slice(0, 5)
              .map((d) => {
                const name = menuNameById.get(d.menuItemId) ?? d.menuItemId;
                return `${name} (${d.maxServings} suất ZONE / ${d.mainMaxServings} MAIN)`;
              })
              .join(" · ")}
          </MutedText>
        ) : null}

        {inTransitTransfers.length > 0 ? (
          <div className="space-y-2 pt-1">
            {inTransitTransfers.map((tr) => {
              const destName = whNameById.get(tr.destWarehouseId) ?? tr.destWarehouseId;
              const itemsDesc = tr.lines
                .map((l) => {
                  const name = ingMap.get(l.ingredientId)?.name ?? l.ingredientId;
                  return `${name}: ${l.shippedQty || l.requestedQty} ${l.unit}`;
                })
                .join(", ");
              return (
                <div
                  key={tr.id}
                  className={
                    "flex flex-wrap items-center justify-between gap-2 " +
                    "rounded-lg border border-emerald-300 bg-emerald-50 " +
                    "px-3 py-2 text-xs dark:border-emerald-800 dark:bg-emerald-950/30"
                  }
                >
                  <div className="flex items-center gap-2">
                    <Truck className="size-4 text-emerald-700 dark:text-emerald-400" />
                    <span className="font-semibold">{tr.documentNo}</span>
                    <span>→ {destName}:</span>
                    <span className="text-muted-foreground">{itemsDesc}</span>
                  </div>
                  {!readOnly ? (
                    <Button
                      size="sm"
                      disabled={receivingId === tr.id}
                      onClick={() => void handleConfirmReceive(tr.id)}
                    >
                      Xác nhận đã nhận
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </Stack>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Bảng yêu cầu nguyên liệu (MAIN → ZONE)</DialogTitle>
            <DialogDescription>
              Chọn kho khu vực nhận hàng và nhập số lượng cần bổ sung từ Kho
              Chính ({mainWh.name}).
            </DialogDescription>
          </DialogHeader>

          <Stack gap="sm">
            <InlineRow justify="between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Kho nhận (ZONE):</span>
                <Select
                  value={activeZoneId}
                  onValueChange={(v) => setSelectedZoneId(v ?? "")}
                >
                  <SelectTrigger className="w-[220px]">
                    <SelectValue placeholder="Chọn kho khu vực">
                      {whNameById.get(activeZoneId) ?? "Chọn kho khu vực"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {zoneWarehouses.map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {z.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowAllIngredients((prev) => !prev)}
              >
                {showAllIngredients
                  ? "Chỉ hiện NVL thiếu/hết"
                  : "Hiện tất cả nguyên liệu"}
              </Button>
            </InlineRow>

            <div className="max-h-72 overflow-y-auto rounded-lg border">
              {candidateIngredients.length === 0 ? (
                <p className="text-muted-foreground p-4 text-sm">
                  Không có nguyên liệu nào thiếu tại kho này. Bấm "Hiện tất cả
                  nguyên liệu" để yêu cầu bổ sung thêm.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nguyên liệu</TableHead>
                      <TableHead className="text-right">Tồn ZONE</TableHead>
                      <TableHead className="text-right">Tồn MAIN</TableHead>
                      <TableHead className="text-right">SL yêu cầu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidateIngredients.map((ing) => {
                      const zQty = zoneStockMap.get(ing.id)?.availableQuantity ?? 0;
                      const mQty = mainStockMap.get(ing.id) ?? 0;
                      const val = qtyMap.get(ing.id) ?? "";
                      return (
                        <TableRow key={ing.id}>
                          <TableCell className="text-xs font-medium">
                            {ing.name} ({ing.unit})
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {zQty}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {mQty > 0 ? mQty : "Hết tại MAIN"}
                          </TableCell>
                          <TableCell className="w-32 text-right">
                            <Input
                              type="number"
                              min="0"
                              step="0.1"
                              disabled={mQty <= 0}
                              value={val}
                              onChange={(e) => {
                                const next = new Map(qtyMap);
                                next.set(ing.id, e.target.value);
                                setQtyMap(next);
                              }}
                              className="h-8 text-right text-xs"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </Stack>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button
              disabled={submitting}
              onClick={() => void handleSubmitRequest()}
            >
              Gửi yêu cầu nguyên liệu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SurfaceBox>
  );
}
