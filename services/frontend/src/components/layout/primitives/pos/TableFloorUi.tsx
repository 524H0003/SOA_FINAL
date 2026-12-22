import { Clock, Search } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import type { TableStatus } from "@/src/types/restaurant";
import { Stack, SurfaceBox } from "../CoreLayout";

/** Visual status badge for dining table floor states with clear semantic colors. */
export function TableStatusBadge({
  status,
}: {
  /** Dining table status. */
  readonly status: TableStatus;
}): React.JSX.Element {
  if (status === "OCCUPIED") {
    const occCls =
      "inline-flex items-center gap-1.5 rounded-full border " +
      "border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 " +
      "text-xs font-semibold text-emerald-700 dark:text-emerald-400";
    return (
      <span className={occCls}>
        <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
        Đang phục vụ
      </span>
    );
  }
  if (status === "RESERVED") {
    const resCls =
      "inline-flex items-center gap-1.5 rounded-full border " +
      "border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 " +
      "text-xs font-semibold text-amber-700 dark:text-amber-400";
    return (
      <span className={resCls}>
        <span className="size-2 rounded-full bg-amber-500" />
        Đã đặt trước
      </span>
    );
  }
  if (status === "OUT_OF_SERVICE") {
    const outCls =
      "inline-flex items-center gap-1.5 rounded-full border " +
      "border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 " +
      "text-xs font-semibold text-rose-700 dark:text-rose-400";
    return (
      <span className={outCls}>
        <span className="size-2 rounded-full bg-rose-500" />
        Tạm ngưng
      </span>
    );
  }
  const emptyCls =
    "inline-flex items-center gap-1.5 rounded-full border " +
    "border-border bg-muted/60 px-2.5 py-0.5 text-xs " +
    "font-semibold text-muted-foreground";
  return (
    <span className={emptyCls}>
      <span className="bg-muted-foreground/40 size-2 rounded-full" />
      Bàn trống
    </span>
  );
}

/** Elevated, proportional container for floor dining table cards. */
export function TableCardBox({
  children,
  isOccupied,
}: {
  /** Table card content. */
  readonly children: React.ReactNode;
  /** Whether the table is currently occupied. */
  readonly isOccupied: boolean;
}): React.JSX.Element {
  const borderCls = isOccupied
    ? "border-emerald-500/30 bg-card shadow-sm"
    : "border-border/80 bg-card";
  return (
    <Card
      className={
        "flex h-full flex-col [&>[data-slot=card-content]]:flex-1 " +
        `transition-all duration-200 hover:shadow-md ${borderCls}`
      }
    >
      {children}
    </Card>
  );
}

/** Realistic operational detail box inside dining table floor cards. */
export function TableSessionDetailBox({
  status,
  elapsedLabel,
  paymentLabel,
  isPaidComplete = false,
  roundCount = 0,
  subtotalVnd,
}: {
  /** Current dining table status. */
  readonly status: TableStatus;
  /** Formatted dining elapsed duration e.g. Ngồi 25 phút. */
  readonly elapsedLabel?: string;
  /** Human-readable payment progress text. */
  readonly paymentLabel?: string;
  /** True when all ordered rounds are paid. */
  readonly isPaidComplete?: boolean;
  /** Number of active non-cancelled rounds in session. */
  readonly roundCount?: number;
  /** Formatted bill subtotal string. */
  readonly subtotalVnd?: string;
}): React.JSX.Element {
  if (status === "OCCUPIED") {
    let payCls = "text-xs font-semibold text-muted-foreground";
    if (isPaidComplete) {
      payCls = "text-xs font-semibold text-emerald-700 dark:text-emerald-400";
    } else if (roundCount > 0) {
      payCls = "text-xs font-semibold text-amber-700 dark:text-amber-400";
    }

    return (
      <SurfaceBox>
        <div className="flex min-h-11 w-full items-center justify-between gap-3">
          <Stack gap="xs">
            <span
              className={
                "inline-flex items-center gap-1.5 text-xs " +
                "text-muted-foreground"
              }
            >
              <Clock className="size-3.5" />
              <span>{elapsedLabel ?? "Đang phục vụ"}</span>
            </span>
            <span className={payCls}>{paymentLabel ?? "Chưa gọi món"}</span>
          </Stack>
          <Stack gap="xs">
            <span className="text-muted-foreground text-right text-xs">
              {roundCount > 0 ? "Tổng hóa đơn:" : "Chưa gọi món:"}
            </span>
            <span className="text-right text-sm font-bold tabular-nums">
              {subtotalVnd ?? "0 đ"}
            </span>
          </Stack>
        </div>
      </SurfaceBox>
    );
  }

  if (status === "RESERVED") {
    return (
      <SurfaceBox>
        <div className="flex min-h-11 w-full items-center justify-between gap-3">
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Đã giữ chỗ cho khách đặt trước
          </span>
          <span className="text-muted-foreground text-xs">Chờ khách đến</span>
        </div>
      </SurfaceBox>
    );
  }

  if (status === "OUT_OF_SERVICE") {
    return (
      <SurfaceBox>
        <div className="flex min-h-11 w-full items-center justify-between gap-3">
          <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
            Bàn đang tạm ngưng phục vụ
          </span>
          <span className="text-muted-foreground text-xs">Bảo trì</span>
        </div>
      </SurfaceBox>
    );
  }

  return (
    <SurfaceBox>
      <div className="flex min-h-11 w-full items-center justify-between gap-3">
        <span className="text-muted-foreground text-xs">
          Bàn trống sẵn sàng đón khách
        </span>
        <span className="text-muted-foreground text-xs font-medium">
          Mở bàn khi khách vào
        </span>
      </div>
    </SurfaceBox>
  );
}

/**
 * Horizontal 1-tap zone filter tabs paired with live branch table occupancy
 * summary counters for floor staff.
 */
export function TableFloorFilterBar({
  areas,
  activeArea,
  onSelectArea,
  occupiedCount,
  availableCount,
  trailingAction,
  hideOperationalStats = false,
}: {
  /** Unique branch seating area labels. */
  readonly areas: readonly string[];
  /** Currently selected area filter ("ALL" or area name). */
  readonly activeArea: string;
  /** Callback when staff selects a zone tab. */
  readonly onSelectArea: (area: string) => void;
  /** Count of occupied tables. */
  readonly occupiedCount: number;
  /** Count of available tables. */
  readonly availableCount: number;
  /** Optional count of reserved tables (deprecated). */
  readonly reservedCount?: number;
  /** Optional right-side action button e.g. + Thêm bàn mới. */
  readonly trailingAction?: React.ReactNode;
  /** Hides live floor occupancy counters when viewed by Admin/HTTT. */
  readonly hideOperationalStats?: boolean;
}): React.JSX.Element {
  const areaItems = [
    { value: "ALL", label: "Tất cả khu vực" },
    ...areas.map((a) => ({ value: a, label: a })),
  ];

  return (
    <div
      className={
        "flex flex-col justify-between gap-3 lg:flex-row lg:items-center " +
        "border-border/80 bg-card rounded-2xl border px-4 py-3 shadow-xs"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {areaItems.map((item) => {
          const isActive = item.value === activeArea;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onSelectArea(item.value)}
              className={
                "h-9 rounded-xl px-3.5 text-xs font-semibold sm:text-sm " +
                "cursor-pointer transition-all " +
                (isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 text-foreground hover:bg-muted")
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
        {!hideOperationalStats ? (
          <>
            <span className="text-foreground inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" />
              Đang phục vụ: <strong>{occupiedCount}</strong>
            </span>
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <span className="bg-muted-foreground/50 size-2 rounded-full" />
              Bàn trống:{" "}
              <strong className="text-foreground">{availableCount}</strong>
            </span>
          </>
        ) : null}
        {trailingAction}
      </div>
    </div>
  );
}

/** Occupied table pill metadata shown inside PosTableSwitcherBar. */
export interface PosTableTab {
  /** Dining table identifier. */
  readonly id: string;
  /** Visible table label e.g. B02. */
  readonly tableNumber: string;
  /** Seating zone e.g. Tầng 1. */
  readonly areaName: string;
  /** Real operational billing state of the occupied table. */
  readonly billState: "EMPTY" | "UNPAID" | "PAID";
  /** Formatted total string when billState is UNPAID or PAID. */
  readonly billTotalText: string;
}

/**
 * Horizontal 1-tap switcher displaying all currently occupied dining tables
 * with accurate end-of-meal status (Chưa gọi món / Tạm tính).
 */
export function PosTableSwitcherBar({
  tables,
  activeTableId,
  onSelectTable,
}: {
  /** List of occupied branch tables. */
  readonly tables: readonly PosTableTab[];
  /** Currently active POS table id. */
  readonly activeTableId: string;
  /** Table selection handler. */
  readonly onSelectTable: (tableId: string) => void;
}): React.JSX.Element {
  const [selectedArea, setSelectedArea] = useState<string>("ALL");
  const [tableQuery, setTableQuery] = useState<string>("");

  const areas = Array.from(new Set(tables.map((t) => t.areaName)));
  const cleanQuery = tableQuery.trim().toLowerCase();
  const visibleTables = tables.filter((t) => {
    const matchArea = selectedArea === "ALL" || t.areaName === selectedArea;
    const matchQuery =
      cleanQuery.length === 0 ||
      t.tableNumber.toLowerCase().includes(cleanQuery) ||
      t.areaName.toLowerCase().includes(cleanQuery);
    return matchArea && matchQuery;
  });

  return (
    <div className="flex flex-col gap-2.5">
      {tables.length > 6 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant={selectedArea === "ALL" ? "default" : "outline"}
              onClick={() => setSelectedArea("ALL")}
            >
              Tất cả
            </Button>
            {areas.map((area) => (
              <Button
                key={area}
                size="sm"
                variant={selectedArea === area ? "default" : "outline"}
                onClick={() => setSelectedArea(area)}
              >
                {area}
              </Button>
            ))}
          </div>
          <div className="relative w-44">
            <Search
              className={
                "text-muted-foreground absolute top-1/2 left-2.5 size-3.5 " +
                "pointer-events-none -translate-y-1/2"
              }
            />
            <Input
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              placeholder="Tìm số bàn..."
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {visibleTables.map((tbl) => {
          const isActive = tbl.id === activeTableId;
          const isUnpaid = tbl.billState === "UNPAID";
          const isPaid = tbl.billState === "PAID";
          const pillLabel = isUnpaid
            ? `Tạm tính · ${tbl.billTotalText}`
            : isPaid
              ? `Đã thanh toán · ${tbl.billTotalText}`
              : "Chưa gọi món";
          let pillCls = isActive
            ? "bg-primary-foreground/15 text-primary-foreground"
            : "bg-muted text-muted-foreground";

          if (isUnpaid) {
            pillCls = isActive
              ? "bg-amber-400 text-amber-950"
              : "bg-amber-100 text-amber-950 border border-amber-300";
          }

          return (
            <button
              key={tbl.id}
              type="button"
              onClick={() => onSelectTable(tbl.id)}
              className={
                "flex shrink-0 items-center justify-between gap-3 rounded-2xl border " +
                "cursor-pointer px-3.5 py-2.5 text-left transition-all " +
                "min-w-48 active:scale-95 " +
                (isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/80 bg-card hover:bg-muted/60 " +
                    "text-foreground shadow-xs")
              }
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-extrabold">
                  Bàn {tbl.tableNumber}
                </span>
                <span
                  className={
                    "text-[11px] " +
                    (isActive
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground")
                  }
                >
                  {tbl.areaName}
                </span>
              </div>

              <span
                className={
                  "rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap " +
                  pillCls
                }
              >
                {pillLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Modern spacious POS menu item tile with clickable customization surface,
 * rounded dish thumbnail, category, price, draft count, and quick-add action.
 */
