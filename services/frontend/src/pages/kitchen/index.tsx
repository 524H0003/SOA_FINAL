import { useEffect, useRef, useState } from "react";

import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  EmptyState,
  GridLayout,
  type KdsStationCount,
  KdsTicketCard,
  KdsToolbar,
  PageContainer,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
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

  return (
    <BackofficeLayout
      sectionTitle="KDS"
      anyOfMask={PERMISSIONS.ORDER_PROCESS | PERMISSIONS.PAYMENT_MAN}
    >
      <PageContainer>
        <Stack gap="lg">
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
