import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  GridLayout,
  type KdsStationCount,
  KdsTicketCard,
  KdsToolbar,
  PageContainer,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type KitchenStation,
  type OrderRecord,
  type OrderStatus,
  PERMISSIONS,
} from "@/src/types/restaurant";
import {
  formatTimeShort,
  getElapsedMinutes,
  hasBitPermission,
} from "@/src/utils/formatters";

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

/** Returns action button text for each KDS preparation stage. */
function getKdsActionLabel(status: OrderStatus): string {
  if (status === "PENDING_KITCHEN") {
    return "Bắt đầu làm";
  }
  if (status === "PREPARING") {
    return "Xong tất cả món";
  }
  return "Đã mang lên bàn";
}

/**
 * Kitchen Display System (KDS) structured as a high-legibility ticket grid
 * scoped to the active branch and sorted FIFO without billing/BOM clutter.
 */
function KitchenPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();
  const [viewMode, setViewMode] = useState<"ACTIVE" | "SERVED">("ACTIVE");
  const [station, setStation] = useState<StationFilter>("ALL");

  const bitmask = currentUser?.bitmask ?? 0;
  const isAdminMonitor = currentUser?.role === "ADMIN";
  const isAdminOrManager =
    hasBitPermission(bitmask, PERMISSIONS.USER_WRITE) ||
    hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN);
  const canProcessKitchen = hasBitPermission(
    bitmask,
    PERMISSIONS.ORDER_PROCESS,
  );

  const allowedStations: readonly KitchenStation[] = isAdminOrManager
    ? ["HOT_POT", "COLD_PREP", "BAR"]
    : canProcessKitchen
      ? ["HOT_POT", "COLD_PREP"]
      : ["BAR"];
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
    (ord) => ord.status === "PENDING_KITCHEN" || ord.status === "PREPARING",
  );
  const servedQueue = branchOrders.filter((ord) => ord.status === "SERVED");
  const modeOrders: readonly OrderRecord[] =
    viewMode === "ACTIVE" ? activeQueue : servedQueue;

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
        return viewMode === "SERVED" || !line.isReady;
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
    ord.lines.some((line) => {
      if (!allowedStations.includes(line.station)) {
        return false;
      }
      const matchStation =
        effectiveStation === "ALL" || line.station === effectiveStation;
      if (!matchStation) {
        return false;
      }
      return viewMode === "SERVED" || !line.isReady;
    }),
  );

  /** Moves order ticket to next preparation stage. */
  async function handleAdvance(orderId: string): Promise<void> {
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
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UtensilsCrossed />
                </EmptyMedia>
                <EmptyTitle>
                  {viewMode === "ACTIVE"
                    ? "Hiện không có phiếu đang chờ chế biến"
                    : "Không có món đang chờ mang ra bàn"}
                </EmptyTitle>
                <EmptyDescription>
                  Các đơn mới từ bàn ăn sẽ tự động hiển thị tại đây theo đúng
                  thứ tự thời gian.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <GridLayout cols={3}>
              {visibleOrders.map((ord) => {
                const indexedLines = ord.lines.map((line, lineIndex) => ({
                  line,
                  lineIndex,
                }));
                const ticketLines = indexedLines
                  .filter(({ line }) => {
                    if (!allowedStations.includes(line.station)) {
                      return false;
                    }
                    const matchStation =
                      effectiveStation === "ALL" ||
                      line.station === effectiveStation;
                    if (!matchStation) {
                      return false;
                    }
                    return ord.status === "SERVED" || !line.isReady;
                  })
                  .map(({ line, lineIndex }) => ({
                    lineIndex,
                    name: line.name,
                    modifierName: line.modifierName,
                    quantity: line.quantity,
                    stationLabel: getShortStationLabel(line.station),
                    note: line.note,
                  }));

                return (
                  <KdsTicketCard
                    key={ord.id}
                    tableNumber={ord.tableNumber}
                    createdTimeLabel={formatTimeShort(ord.createdAt)}
                    elapsedMinutes={getElapsedMinutes(ord.createdAt)}
                    status={ord.status}
                    lines={ticketLines}
                    actionLabel={
                      isAdminMonitor ? undefined : getKdsActionLabel(ord.status)
                    }
                    onAdvance={
                      isAdminMonitor ? undefined : () => handleAdvance(ord.id)
                    }
                    onToggleLineReady={
                      !isAdminMonitor && ord.status !== "SERVED"
                        ? (lineIdx) => handleToggleLine(ord.id, lineIdx)
                        : undefined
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
