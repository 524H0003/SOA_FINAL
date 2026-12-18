import { AlertTriangle, ClipboardList, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  EmptyState,
  GridLayout,
  InlineRow,
  type KdsStationCount,
  KdsTicketCard,
  KdsToolbar,
  MutedText,
  PageContainer,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { KdsReplenishmentPanel } from "@/src/components/kitchen/KdsReplenishmentPanel";
import { KdsShiftPrepDialog } from "@/src/components/kitchen/KdsShiftPrepDialog";
import {
  type KdsPrepItem,
  useKdsShiftPrep,
} from "@/src/components/kitchen/useKdsShiftPrep";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import {
  type KitchenStation,
  type OrderRecord,
  PERMISSIONS,
} from "@/src/types/restaurant";
import { formatTimeShort } from "@/src/utils/formatters";

/** Station filter option for Kitchen Display System toolbar. */
type StationFilter = "ALL" | KitchenStation;

/** Returns concise Vietnamese station label for KDS ticket badges. */
function getShortStationLabel(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng";
    case "COLD_PREP":
      return "Bếp Lạnh";
    case "BAR":
      return "Quầy Bar";
  }
}

/**
 * Kitchen Display System (KDS) structured as a high-legibility ticket grid
 * scoped to the active branch and sorted FIFO without billing/BOM clutter.
 */
function KitchenPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();
  const [viewMode, setViewMode] = useState<"ACTIVE" | "SERVED">("ACTIVE");
  const [station, setStation] = useState<StationFilter>("ALL");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [prepModalOpen, setPrepModalOpen] = useState<boolean>(false);
  const [prepDrafts, setPrepDrafts] = useState<readonly KdsPrepItem[]>([]);
  const [prepQtyInputs, setPrepQtyInputs] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [showPrepDetails, setShowPrepDetails] = useState<boolean>(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isAdminMonitor = currentUser?.role === "ADMIN";
  const allowedStations: readonly KitchenStation[] = [
    "HOT_POT",
    "COLD_PREP",
    "BAR",
  ];
  const effectiveStation: StationFilter =
    allowedStations.length === 1 ? (allowedStations[0] ?? "BAR") : station;

  const branchOrders = state.orders
    .filter((ord) => ord.branchId === state.activeBranchId)
    .slice()
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

  const activeQueue = branchOrders.filter(
    (ord) =>
      ord.status !== "CANCELLED" &&
      ord.status !== "COMPLETED" &&
      ord.lines.some((l) => !l.isReady),
  );
  const servedQueue = branchOrders.filter(
    (ord) =>
      ord.status !== "CANCELLED" &&
      ord.status !== "COMPLETED" &&
      ord.lines.some((l) => Boolean(l.isReady) && !l.isDelivered),
  );
  const modeOrders: readonly OrderRecord[] =
    viewMode === "ACTIVE" ? activeQueue : servedQueue;

  /** Checks whether a dish line belongs in the active or delivery tab. */
  function isLineInView(line: OrderRecord["lines"][number]): boolean {
    if (!allowedStations.includes(line.station)) {
      return false;
    }
    if (effectiveStation !== "ALL" && line.station !== effectiveStation) {
      return false;
    }
    return viewMode === "ACTIVE"
      ? !line.isReady
      : Boolean(line.isReady) && !line.isDelivered;
  }

  /** Counts mode orders having remaining visible dishes for a station. */
  function countByStation(target: StationFilter): number {
    return modeOrders.filter((ord) =>
      ord.lines.some((line) => {
        if (!allowedStations.includes(line.station)) {
          return false;
        }
        const matchStation = target === "ALL" || line.station === target;
        if (!matchStation) {
          return false;
        }
        return viewMode === "ACTIVE"
          ? !line.isReady
          : Boolean(line.isReady) && !line.isDelivered;
      }),
    ).length;
  }

  const stationCounts: readonly KdsStationCount[] =
    allowedStations.length === 1
      ? [
          {
            id: allowedStations[0] ?? "BAR",
            label: getShortStationLabel(allowedStations[0] ?? "BAR"),
            count: countByStation(allowedStations[0] ?? "BAR"),
          },
        ]
      : [
          { id: "ALL", label: "Tất cả", count: countByStation("ALL") },
          ...allowedStations.map((st) => ({
            id: st,
            label: getShortStationLabel(st),
            count: countByStation(st),
          })),
        ];

  const visibleOrders = modeOrders.filter((ord) =>
    ord.lines.some((line) => isLineInView(line)),
  );

  const servedSinceRef = useRef<Map<string, number>>(new Map());

  /** Moves order ticket to next preparation stage. */
  async function handleAdvance(orderId: string): Promise<void> {
    if (!servedSinceRef.current.has(orderId)) {
      servedSinceRef.current.set(orderId, Date.now());
    }
    const res = await restaurantService.advanceKitchenOrder(orderId);
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
    }
  }

  /** Marks an individual dish ready on KDS so service staff can run it early. */
  async function handleToggleLine(
    orderId: string,
    lineIndex: number,
  ): Promise<void> {
    const res = await restaurantService.toggleOrderLineReady(
      orderId,
      lineIndex,
    );
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
    }
  }

  /** Marks one ready dish or all ready dishes on a ticket delivered to table. */
  async function handleDeliver(
    orderId: string,
    lineIndex?: number,
  ): Promise<void> {
    const res = await restaurantService.deliverOrderLines(orderId, lineIndex);
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
    }
  }

  const branchAvailability = (state.dailyAvailability ?? []).filter(
    (d) => d.branchId === state.activeBranchId,
  );
  const branchWarehouses = state.warehouses.filter(
    (w) => w.branchId === state.activeBranchId,
  );
  const branchWarehouseIds = new Set(branchWarehouses.map((w) => w.id));
  const branchWarehouseStocks = (state.warehouseStocks ?? []).filter((s) =>
    branchWarehouseIds.has(s.warehouseId),
  );
  const branchTransfers = (state.stockTransfers ?? []).filter(
    (t) =>
      branchWarehouseIds.has(t.sourceWarehouseId) ||
      branchWarehouseIds.has(t.destWarehouseId),
  );

  const shiftPrep = useKdsShiftPrep(
    state.activeBranchId,
    state.menuItems,
    state.ingredients,
    branchWarehouseStocks,
    branchWarehouses,
    branchOrders,
  );

  /** Opens BOM-based start-of-shift prep modal synced with current stock. */
  function openShiftPrepModal(): void {
    const drafts = shiftPrep.buildInitialDrafts();
    setPrepDrafts(drafts);
    const nextInputs = new Map<string, string>();
    for (const item of drafts) {
      nextInputs.set(item.ingredientId, String(item.syncedStockQty));
    }
    setPrepQtyInputs(nextInputs);
    setPrepModalOpen(true);
  }

  /** Updates one editable prep quantity input inside modal. */
  function updatePrepQtyInput(ingredientId: string, val: string): void {
    setPrepQtyInputs((prev) => {
      const next = new Map(prev);
      next.set(ingredientId, val);
      return next;
    });
  }

  /** Confirms and loads shift quantities into KDS temporary memory (no DB write). */
  function handleConfirmShiftPrep(): void {
    const confirmed: KdsPrepItem[] = prepDrafts.map((item) => {
      const parsed = Number((prepQtyInputs.get(item.ingredientId) ?? "").trim());
      const qty =
        Number.isFinite(parsed) && parsed >= 0 ? parsed : item.syncedStockQty;
      return { ...item, preparedQty: qty };
    });
    shiftPrep.confirmPrep(confirmed);
    setPrepModalOpen(false);
    setShowPrepDetails(true);
    toast.success(
      `Đã nạp ${confirmed.length} nguyên liệu vào bộ nhớ tạm KDS (không trừ DB kho).`,
    );
  }

  return (
    <BackofficeLayout
      sectionTitle="KDS"
      anyOfMask={PERMISSIONS.ORDER_PROCESS | PERMISSIONS.PAYMENT_MAN}
    >
      <PageContainer>
        <Stack gap="lg">
          <SurfaceBox>
            <Stack gap="sm">
              <InlineRow justify="between">
                <InlineRow gap="sm">
                  <strong>Chuẩn bị nguyên liệu đầu ca (Bộ nhớ tạm KDS)</strong>
                  {shiftPrep.session ? (
                    <Badge variant="secondary">
                      Đã nạp lúc {formatTimeShort(shiftPrep.session.preparedAt)}{" "}
                      · {shiftPrep.status.items.length} NVL
                    </Badge>
                  ) : (
                    <Badge variant="outline">Chưa nạp nguyên liệu đầu ca</Badge>
                  )}
                  {shiftPrep.status.outOfStockDishes.length > 0 ? (
                    <Badge variant="destructive">
                      <AlertTriangle className="mr-1 size-3.5" />
                      HẾT {shiftPrep.status.outOfStockDishes.length} MÓN NGAY
                      LẬP TỨC
                    </Badge>
                  ) : null}
                  {shiftPrep.status.lowStockIngredients.length > 0 ? (
                    <Badge variant="default">
                      Sắp hết {shiftPrep.status.lowStockIngredients.length} NVL
                    </Badge>
                  ) : null}
                </InlineRow>
                <InlineRow gap="xs">
                  {shiftPrep.session ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowPrepDetails((p) => !p)}
                      >
                        {showPrepDetails ? "Thu gọn" : "Chi tiết bộ nhớ tạm"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          shiftPrep.clearPrep();
                          toast.info("Đã xóa bộ nhớ tạm KDS của ca hiện tại.");
                        }}
                      >
                        <RotateCcw />
                        Đặt lại
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant={shiftPrep.session ? "outline" : "default"}
                    onClick={openShiftPrepModal}
                  >
                    <ClipboardList />
                    {shiftPrep.session
                      ? "Cập nhật chuẩn bị ca"
                      : "Chuẩn bị nguyên liệu"}
                  </Button>
                </InlineRow>
              </InlineRow>

              {shiftPrep.status.outOfStockDishes.length > 0 ? (
                <div
                  className={
                    "border-destructive/50 bg-destructive/10 text-destructive " +
                    "rounded-lg border px-3 py-2 text-xs font-medium"
                  }
                >
                  Cảnh báo hết món (tính theo bộ nhớ tạm KDS, đã trừ{" "}
                  {shiftPrep.status.deductedOrderCount} đơn mới vào ca):{" "}
                  {shiftPrep.status.outOfStockDishes
                    .map(
                      (d) =>
                        `${d.dishName} (hết ${d.limitingIngredientName})`,
                    )
                    .join(" · ")}
                </div>
              ) : shiftPrep.session ? (
                <MutedText>
                  Đã tự động trừ BOM cho {shiftPrep.status.deductedOrderCount}{" "}
                  đơn mới vào KDS (bỏ qua đơn hủy, không cập nhật DB kho — cuối
                  ngày kiểm kê sau).
                </MutedText>
              ) : (
                <MutedText>
                  Đầu ca bấm &ldquo;Chuẩn bị nguyên liệu&rdquo; để đồng bộ danh
                  sách theo thực đơn và nạp vào bộ nhớ tạm KDS.
                </MutedText>
              )}

              {showPrepDetails && shiftPrep.status.items.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {shiftPrep.status.items.map((item) => (
                    <div
                      key={item.ingredientId}
                      className={
                        "flex items-center justify-between rounded-lg " +
                        "bg-background border px-3 py-2 text-xs"
                      }
                    >
                      <span className="max-w-[170px] truncate font-medium">
                        {item.name}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MutedText>
                          Còn {item.remainingQty}/{item.preparedQty} {item.unit}
                        </MutedText>
                        <Badge
                          variant={
                            item.alertState === "OUT"
                              ? "destructive"
                              : item.alertState === "LOW"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {item.alertState === "OUT"
                            ? "Hết"
                            : item.alertState === "LOW"
                              ? "Sắp hết"
                              : "Đủ"}
                        </Badge>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </Stack>
          </SurfaceBox>

          <KdsShiftPrepDialog
            open={prepModalOpen}
            onOpenChange={setPrepModalOpen}
            draftItems={prepDrafts}
            qtyInputs={prepQtyInputs}
            onUpdateQty={updatePrepQtyInput}
            onSyncFromStock={openShiftPrepModal}
            onConfirmLoad={handleConfirmShiftPrep}
          />

          <KdsReplenishmentPanel
            warehouses={branchWarehouses}
            warehouseStocks={branchWarehouseStocks}
            dailyAvailability={branchAvailability}
            stockTransfers={branchTransfers}
            ingredients={state.ingredients}
            menuItems={state.menuItems}
            readOnly={isAdminMonitor}
            onRefresh={refreshState}
          />

          <KdsToolbar
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            activeCount={activeQueue.length}
            servedCount={servedQueue.length}
            stations={stationCounts}
            selectedStation={effectiveStation}
            onStationChange={setStation}
          />

          {visibleOrders.length === 0 ? (
            <EmptyState
              title={
                viewMode === "ACTIVE"
                  ? "Hiện không có phiếu đang chờ chế biến"
                  : "Không có món đang chờ mang ra bàn"
              }
              description={
                "Các đơn mới từ bàn ăn sẽ tự động hiển thị tại đây theo " +
                "đúng thứ tự thời gian."
              }
            />
          ) : (
            <GridLayout cols={3}>
              {visibleOrders.map((ord) => {
                const indexedLines = ord.lines.map((line, lineIndex) => ({
                  line,
                  lineIndex,
                }));
                const ticketLines = indexedLines
                  .filter(({ line }) => isLineInView(line))
                  .map(({ line, lineIndex }) => ({
                    lineIndex,
                    name: line.name,
                    modifierName: line.modifierName,
                    quantity: line.quantity,
                    stationLabel: getShortStationLabel(line.station),
                    note: line.note,
                  }));

                const isServed = viewMode === "SERVED";
                if (isServed && !servedSinceRef.current.has(ord.id)) {
                  servedSinceRef.current.set(ord.id, nowMs);
                }
                const startMs = isServed
                  ? (servedSinceRef.current.get(ord.id) ?? nowMs)
                  : new Date(ord.createdAt).getTime();
                const elapsedSeconds = Math.max(
                  0,
                  Math.floor((nowMs - startMs) / 1000),
                );

                return (
                  <KdsTicketCard
                    key={ord.id}
                    tableNumber={ord.tableNumber}
                    createdTimeLabel={formatTimeShort(ord.createdAt)}
                    elapsedSeconds={elapsedSeconds}
                    isServedView={isServed}
                    status={ord.status}
                    lines={ticketLines}
                    actionLabel={
                      isAdminMonitor
                        ? undefined
                        : isServed
                          ? "Đã mang lên bàn"
                          : "Xong tất cả món"
                    }
                    onAdvance={
                      isAdminMonitor
                        ? undefined
                        : isServed
                          ? () => handleDeliver(ord.id)
                          : () => handleAdvance(ord.id)
                    }
                    onToggleLineReady={
                      isAdminMonitor || isServed
                        ? undefined
                        : isServed
                          ? (lineIdx) => handleDeliver(ord.id, lineIdx)
                          : (lineIdx) => handleToggleLine(ord.id, lineIdx)
                    }
                  />
                );
              })}
            </GridLayout>
          )}
        </Stack>
      </PageContainer>
    </BackofficeLayout>
  );
}

export default KitchenPage;
