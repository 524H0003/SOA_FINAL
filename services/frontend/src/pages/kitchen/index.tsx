import { AlertTriangle, RefreshCw } from "lucide-react";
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
  const [isRefreshingPrep, setIsRefreshingPrep] = useState<boolean>(false);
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
  const replenishItems = branchAvailability.filter((d) => d.needsReplenishment);
  const depletedItems = branchAvailability.filter((d) => !d.isAvailable);
  const menuNameById = new Map(state.menuItems.map((m) => [m.id, m.name]));
  const ingNameById = new Map(state.ingredients.map((i) => [i.id, i.name]));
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

  /** Recalculates shift availability across ZONE and MAIN warehouses. */
  async function handleRefreshShiftPrep(): Promise<void> {
    if (!state.activeBranchId) {
      return;
    }
    setIsRefreshingPrep(true);
    const res = await restaurantService.refreshShiftAvailability(
      state.activeBranchId,
      true,
    );
    setIsRefreshingPrep(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Đã đồng bộ tồn kho đầu ca (Kho khu vực & Kho chính).");
    refreshState();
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
                  <strong>
                    Chuẩn bị nguyên liệu đầu ca (Kho Bếp / Bar · ZONE)
                  </strong>
                  {replenishItems.length > 0 ? (
                    <Badge variant="default">
                      <AlertTriangle className="mr-1 size-3.5" />
                      {replenishItems.length} món cần tiếp kho (MAIN → ZONE)
                    </Badge>
                  ) : null}
                  {depletedItems.length > 0 ? (
                    <Badge variant="destructive">
                      {depletedItems.length} món tạm hết cả Kho Bếp & Kho Chính
                    </Badge>
                  ) : null}
                </InlineRow>
                <InlineRow gap="xs">
                  {branchAvailability.length > 0 ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowPrepDetails((p) => !p)}
                    >
                      {showPrepDetails ? "Thu gọn" : "Chi tiết tồn ca"}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isRefreshingPrep}
                    onClick={() => void handleRefreshShiftPrep()}
                  >
                    <RefreshCw
                      className={isRefreshingPrep ? "animate-spin" : ""}
                    />
                    Đồng bộ tồn ca
                  </Button>
                </InlineRow>
              </InlineRow>

              {replenishItems.length > 0 ? (
                <MutedText>
                  Cần chuyển hàng từ Kho Chính → Kho Khu Vực:{" "}
                  {replenishItems
                    .slice(0, 4)
                    .map((item) => {
                      const dishName =
                        menuNameById.get(item.menuItemId) ?? item.menuItemId;
                      const ingName = item.limitingIngredientId
                        ? ingNameById.get(item.limitingIngredientId)
                        : undefined;
                      const ingLabel = ingName ? ` (${ingName})` : "";
                      return `${dishName}${ingLabel}: Kho Chính còn ${
                        item.mainMaxServings
                      } suất`;
                    })
                    .join(" · ")}
                </MutedText>
              ) : null}

              {showPrepDetails && branchAvailability.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {branchAvailability.slice(0, 12).map((row) => (
                    <div
                      key={row.id}
                      className={
                        "flex items-center justify-between rounded-lg " +
                        "bg-background border px-3 py-2 text-xs"
                      }
                    >
                      <span className="max-w-[170px] truncate font-medium">
                        {menuNameById.get(row.menuItemId) ?? row.menuItemId}
                      </span>
                      <MutedText>
                        Khu vực: {row.maxServings} | Chính:{" "}
                        {row.mainMaxServings}
                      </MutedText>
                    </div>
                  ))}
                </div>
              ) : null}
            </Stack>
          </SurfaceBox>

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
