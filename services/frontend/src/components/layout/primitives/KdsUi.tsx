import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
} from "@/components/ui/card";




import type {
  KitchenStation,
  OrderStatus,
} from "@/src/types/restaurant";

/** Station filter counter item rendered inside KdsToolbar. */
export interface KdsStationCount {
  /** Station identifier or ALL. */
  readonly id: "ALL" | KitchenStation;
  /** Concise Vietnamese station title. */
  readonly label: string;
  /** Number of matching tickets in current KDS view mode. */
  readonly count: number;
}

/**
 * Clean 2-mode toolbar for real-world KDS screens separating active kitchen prep
 * tickets from ready-to-serve food runner tickets alongside station counters.
 */
export function KdsToolbar({
  viewMode,
  onViewModeChange,
  activeCount,
  servedCount,
  stations,
  selectedStation,
  onStationChange,
}: {
  /** Active screen mode. */
  readonly viewMode: "ACTIVE" | "SERVED";
  /** Screen mode callback. */
  readonly onViewModeChange: (mode: "ACTIVE" | "SERVED") => void;
  /** Count of tickets currently in ACTIVE queue. */
  readonly activeCount: number;
  /** Count of tickets waiting to be served to table. */
  readonly servedCount: number;
  /** Station filter counters. */
  readonly stations: readonly KdsStationCount[];
  /** Currently active station filter. */
  readonly selectedStation: "ALL" | KitchenStation;
  /** Station change callback. */
  readonly onStationChange: (st: "ALL" | KitchenStation) => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex flex-col lg:flex-row lg:items-center justify-between gap-3 " +
        "rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-xs"
      }
    >
      <div className="flex items-center gap-2 rounded-xl bg-muted/60 p-1 w-fit">
        <button
          type="button"
          onClick={() => onViewModeChange("ACTIVE")}
          className={
            "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold " +
            "transition-all cursor-pointer " +
            (viewMode === "ACTIVE"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground")
          }
        >
          Đang cần làm{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange("SERVED")}
          className={
            "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold " +
            "transition-all cursor-pointer " +
            (viewMode === "SERVED"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground")
          }
        >
          Chờ mang ra bàn{servedCount > 0 ? ` (${servedCount})` : ""}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {stations.map((st) => {
          const isActive = st.id === selectedStation;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onStationChange(st.id)}
              className={
                "h-9 px-3.5 rounded-xl text-xs sm:text-sm font-semibold " +
                "transition-all cursor-pointer " +
                (isActive
                  ? "bg-foreground text-background shadow-xs"
                  : "bg-muted/70 text-foreground hover:bg-muted")
              }
            >
              {st.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Prepared dish item displayed inside KdsTicketCard without billing/BOM clutter. */
export interface KdsTicketLineItem {
  /** Original zero-based index inside OrderRecord.lines. */
  readonly lineIndex: number;
  /** Dish display title. */
  readonly name: string;
  /** Selected size / flavor modifier. */
  readonly modifierName: string;
  /** Portion count. */
  readonly quantity: number;
  /** Short readable kitchen station badge e.g. Bếp Nóng. */
  readonly stationLabel: string;
  /** Special culinary preparation note (empty string when none). */
  readonly note: string;
}

const SLA_SECONDS = 5 * 60;
const SERVE_SLA_SECONDS = 3 * 60;

/** Formats SLA countdown MM:SS, switching to count-up when overdue. */
function formatSlaClock(
  elapsedSeconds: number,
  limitSeconds: number = SLA_SECONDS,
): {
  /** Formatted MM:SS countdown or overdue timer string. */
  readonly label: string;
  /** True when elapsed duration exceeds SLA limit. */
  readonly isOverdue: boolean;
} {
  const safeSec = Math.max(0, Math.floor(elapsedSeconds));
  const isOverdue = safeSec > limitSeconds;
  const displaySec = isOverdue ? safeSec - limitSeconds : limitSeconds - safeSec;
  const mins = String(Math.floor(displaySec / 60)).padStart(2, "0");
  const secs = String(displaySec % 60).padStart(2, "0");
  return { label: `${mins}:${secs}`, isOverdue };
}

/**
 * High-legibility Kitchen Display System ticket card designed for kitchen pass
 * screens with flush header, 12-minute SLA countdown, and per-dish actions.
 */
export function KdsTicketCard({
  tableNumber,
  createdTimeLabel,
  elapsedSeconds,
  isServedView = false,
  status,
  lines,
  actionLabel,
  onAdvance,
  onToggleLineReady,
}: {
  /** Dining table number e.g. B04. */
  readonly tableNumber: string;
  /** HH:mm time order arrived in kitchen. */
  readonly createdTimeLabel: string;
  /** Elapsed wait seconds since order arrival. */
  readonly elapsedSeconds: number;
  /** True when rendering inside ready-to-serve delivery view. */
  readonly isServedView?: boolean;
  /** Current workflow stage. */
  readonly status: OrderStatus;
  /** Kitchen station lines shown on this ticket. */
  readonly lines: readonly KdsTicketLineItem[];
  /** Action label rendered on full-width bump button. */
  readonly actionLabel?: string;
  /** Optional advance stage handler (omitted in read-only mode). */
  readonly onAdvance?: () => void;
  /** Optional individual dish action handler. */
  readonly onToggleLineReady?: (lineIndex: number) => void;
}): React.JSX.Element {
  const sla = formatSlaClock(
    elapsedSeconds,
    isServedView ? SERVE_SLA_SECONDS : SLA_SECONDS,
  );
  const isOverdue = sla.isOverdue;

  let headerCls =
    "bg-muted/60 border-b border-border/80 px-4 py-3.5 " +
    "flex items-center justify-between gap-3";
  let titleCls = "text-xl font-extrabold tracking-tight text-foreground";
  let timeCls = "text-xs font-semibold text-muted-foreground";
  let statusCls = "text-xs font-semibold text-foreground/80";
  let statusText =
    status === "PREPARING" ? "Đang chế biến" : "Đang chuẩn bị";
  let timerCls =
    "inline-flex items-center gap-1 rounded-full border border-border " +
    "bg-background px-2.5 py-1 text-xs font-bold tabular-nums";

  if (isOverdue) {
    headerCls =
      "bg-rose-600 text-white border-b border-rose-700 px-4 py-3.5 " +
      "flex items-center justify-between gap-3";
    titleCls = "text-xl font-extrabold tracking-tight text-white";
    timeCls = "text-xs font-semibold text-white/85";
    statusCls = "text-xs font-semibold text-white/95";
    statusText = isServedView ? "Quá giờ mang ra bàn" : "Quá giờ ra món";
    timerCls =
      "inline-flex items-center gap-1 rounded-full bg-white/20 " +
      "px-2.5 py-1 text-xs font-bold text-white tabular-nums";
  } else if (isServedView) {
    headerCls =
      "bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-3.5 " +
      "flex items-center justify-between gap-3";
    statusText = "Đã xong · Chờ mang ra bàn";
    timerCls =
      "inline-flex items-center gap-1 rounded-full bg-emerald-600 " +
      "px-2.5 py-1 text-xs font-bold text-white tabular-nums";
  }

  return (
    <Card
      className={
        "overflow-hidden border border-border/80 shadow-xs " +
        "flex flex-col py-0 gap-0 self-start"
      }
    >
      <div className={headerCls}>
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <strong className={titleCls}>Bàn {tableNumber}</strong>
            <span className={timeCls}>{createdTimeLabel}</span>
          </div>
          <span className={statusCls}>{statusText}</span>
        </div>

        <span className={timerCls}>
          <Clock className="size-3.5" />
          <span>{sla.label}</span>
        </span>
      </div>

      <div className="p-4 flex flex-col gap-2.5">
        {lines.map((line) => {
          const cleanNote = line.note.trim();
          const canTap = onToggleLineReady !== undefined;
          const cardCls =
            "rounded-xl border border-border/70 bg-muted/25 p-3 " +
            "flex flex-col gap-1.5 text-left w-full transition-all " +
            (canTap
              ? "hover:border-primary/50 hover:bg-muted/50 cursor-pointer " +
                "active:scale-[0.99]"
              : "");

          const inner = (
            <>
              <div className="flex items-start justify-between gap-2 w-full">
                <strong className="text-sm sm:text-base font-bold text-foreground">
                  {line.quantity}× {line.name}
                </strong>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={
                      "rounded-md border border-border/70 bg-background " +
                      "px-2 py-0.5 text-[11px] font-semibold " +
                      "text-muted-foreground shrink-0"
                    }
                  >
                    {line.stationLabel}
                  </span>
                  {canTap ? (
                    <span
                      aria-hidden="true"
                      className={
                        "size-6 rounded-md bg-emerald-600 text-white " +
                        "flex items-center justify-center shrink-0 shadow-xs"
                      }
                    >
                      <Check className="size-3.5 stroke-[2.75]" />
                    </span>
                  ) : null}
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                {line.modifierName}
              </span>
              {cleanNote.length > 0 ? (
                <div
                  className={
                    "mt-0.5 rounded-lg bg-amber-500/12 border " +
                    "border-amber-500/30 px-2.5 py-1.5 text-xs " +
                    "font-semibold text-amber-900 dark:text-amber-200"
                  }
                >
                  Ghi chú: {cleanNote}
                </div>
              ) : null}
            </>
          );

          if (canTap) {
            return (
              <button
                key={`${line.name}-${line.lineIndex}`}
                type="button"
                onClick={() => onToggleLineReady(line.lineIndex)}
                className={cardCls}
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={`${line.name}-${line.lineIndex}`} className={cardCls}>
              {inner}
            </div>
          );
        })}
      </div>

      {onAdvance && actionLabel ? (
        <div className="px-4 pb-4 pt-1">
          <Button
            size="lg"
            className="w-full h-11 font-bold"
            onClick={onAdvance}
          >
            {isServedView ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            <span>{actionLabel}</span>
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
