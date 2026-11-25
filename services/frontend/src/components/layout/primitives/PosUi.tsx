import {
  Banknote,
  Clock,
  Loader2,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  Soup,
  Ticket,
  Trash2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


import { Separator } from "@/components/ui/separator";
import type {
  TableStatus,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import { Stack, SurfaceBox } from "./CoreLayout";
import type { ConsolidatedBillItem } from "./CustomerCartUi";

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
        <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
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
      <span className="size-2 rounded-full bg-muted-foreground/40" />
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
        "h-full flex flex-col [&>[data-slot=card-content]]:flex-1 " +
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
        <div className="min-h-11 flex items-center justify-between gap-3 w-full">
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
            <span className="text-xs text-muted-foreground text-right">
              {roundCount > 0
                ? `Tổng bill (${roundCount} đợt):`
                : "Chưa gọi món:"}
            </span>
            <span className="text-sm font-bold tabular-nums text-right">
              {subtotalVnd ?? "0 Ä‘"}
            </span>
          </Stack>
        </div>
      </SurfaceBox>
    );
  }

  if (status === "RESERVED") {
    return (
      <SurfaceBox>
        <div className="min-h-11 flex items-center justify-between gap-3 w-full">
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Đã giữ chỗ cho khách đặt trước
          </span>
          <span className="text-xs text-muted-foreground">Chờ khách đến</span>
        </div>
      </SurfaceBox>
    );
  }

  if (status === "OUT_OF_SERVICE") {
    return (
      <SurfaceBox>
        <div className="min-h-11 flex items-center justify-between gap-3 w-full">
          <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
            Bàn đang tạm ngưng phục vụ
          </span>
          <span className="text-xs text-muted-foreground">Bảo trì</span>
        </div>
      </SurfaceBox>
    );
  }

  return (
    <SurfaceBox>
      <div className="min-h-11 flex items-center justify-between gap-3 w-full">
        <span className="text-xs text-muted-foreground">
          Bàn trống sẵn sàng đón khách
        </span>
        <span className="text-xs font-medium text-muted-foreground">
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
  reservedCount,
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
  /** Count of reserved tables. */
  readonly reservedCount: number;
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
        "flex flex-col lg:flex-row lg:items-center justify-between gap-3 " +
        "rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-xs"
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
                "h-9 px-3.5 rounded-xl text-xs sm:text-sm font-semibold " +
                "transition-all cursor-pointer " +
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
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <span className="size-2 rounded-full bg-emerald-500" />
              Đang phục vụ: <strong>{occupiedCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-muted-foreground/50" />
              Bàn trống: <strong className="text-foreground">{availableCount}</strong>
            </span>
            <span
              className={
                "inline-flex items-center gap-1.5 text-amber-700 " +
                "dark:text-amber-400"
              }
            >
              <span className="size-2 rounded-full bg-amber-500" />
              Đặt trước: <strong>{reservedCount}</strong>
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
  readonly billState: "EMPTY" | "UNPAID";
  /** Formatted unpaid total string when billState is UNPAID. */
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
              Tất cả{tables.length > 0 ? ` (${tables.length})` : ""}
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
                "size-3.5 text-muted-foreground absolute left-2.5 top-1/2 " +
                "-translate-y-1/2 pointer-events-none"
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
          const pillLabel = isUnpaid
            ? `Tạm tính · ${tbl.billTotalText}`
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
                "px-3.5 py-2.5 text-left transition-all cursor-pointer " +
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
export function PosDishTile({
  name,
  category,
  priceText,
  imageUrl,
  isAvailable,
  draftQty,
  onAdd,
  onCustomize,
  readOnly = false,
}: {
  /** Dish title. */
  readonly name: string;
  /** Culinary category name. */
  readonly category: string;
  /** Formatted unit price string. */
  readonly priceText: string;
  /** Optional thumbnail URL. */
  readonly imageUrl?: string;
  /** Stock availability flag. */
  readonly isAvailable: boolean;
  /** Current quantity in POS draft order. */
  readonly draftQty: number;
  /** Quick add default modifier callback. */
  readonly onAdd: () => void;
  /** Optional click callback opening dish modifier & note picker dialog. */
  readonly onCustomize?: () => void;
  /** Disables ordering actions when viewed in Admin read-only mode. */
  readonly readOnly?: boolean;
}): React.JSX.Element {
  const canCustom = !readOnly && isAvailable && onCustomize !== undefined;

  return (
    <div
      className={
        "rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 " +
        "flex items-center gap-3.5 transition-all hover:border-primary/40 " +
        "hover:shadow-xs " +
        (!isAvailable ? "opacity-55" : "")
      }
    >
      <div
        role={canCustom ? "button" : undefined}
        tabIndex={canCustom ? 0 : undefined}
        onClick={canCustom ? onCustomize : undefined}
        onKeyDown={(e) => {
          if (canCustom && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onCustomize();
          }
        }}
        className={
          "flex items-center gap-3.5 flex-1 min-w-0 " +
          (canCustom ? "cursor-pointer" : "")
        }
      >
        <div
          className={
            "size-16 sm:size-18 rounded-xl overflow-hidden bg-muted shrink-0 " +
            "flex items-center justify-center border border-border/50"
          }
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <Soup className="size-6 text-muted-foreground" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <strong className="text-sm sm:text-base font-bold text-foreground truncate">
            {name}
          </strong>
          <span className="text-xs text-muted-foreground truncate">
            {category}
          </span>
          <span className="text-sm sm:text-base font-extrabold text-foreground">
            {priceText}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {draftQty > 0 ? (
          <span
            className={
              "px-2.5 py-1 rounded-lg bg-primary text-primary-foreground " +
              "text-xs font-extrabold tabular-nums"
            }
          >
            ×{draftQty}
          </span>
        ) : null}
        {readOnly ? (
          !isAvailable ? (
            <span className="text-xs font-medium text-muted-foreground">Hết</span>
          ) : null
        ) : (
          <Button
            size="sm"
            variant={isAvailable ? "outline" : "ghost"}
            disabled={!isAvailable}
            onClick={onAdd}
          >
            {isAvailable ? (
              <>
                <Plus className="size-4" />
                <span>Thêm</span>
              </>
            ) : (
              <span>Hết</span>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Editable POS draft order line featuring compact - / qty / + stepper buttons
 * and instant delete trigger for fast service adjustments.
 */
export function PosDraftLineRow({
  name,
  modifierName,
  quantity,
  lineTotalText,
  onDecrease,
  onIncrease,
  onRemove,
}: {
  /** Dish name. */
  readonly name: string;
  /** Chosen modifier label. */
  readonly modifierName: string;
  /** Draft item quantity. */
  readonly quantity: number;
  /** Formatted line total string. */
  readonly lineTotalText: string;
  /** Decrement handler. */
  readonly onDecrease: () => void;
  /** Increment handler. */
  readonly onIncrease: () => void;
  /** Remove line handler. */
  readonly onRemove: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex items-center justify-between gap-3 rounded-xl border " +
        "border-border/70 bg-muted/30 px-3.5 py-2.5"
      }
    >
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        <strong className="text-sm font-bold text-foreground truncate">
          {name}
        </strong>
        <span className="text-xs text-muted-foreground">
          {modifierName} · {lineTotalText}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDecrease}
          aria-label={`Giảm ${name}`}
          className={
            "size-8 rounded-lg border border-border/80 bg-background " +
            "hover:bg-muted flex items-center justify-center transition-colors"
          }
        >
          <Minus className="size-3.5" />
        </button>
        <span className="w-6 text-center text-sm font-extrabold tabular-nums">
          {quantity}
        </span>
        <button
          type="button"
          onClick={onIncrease}
          aria-label={`TÄƒng ${name}`}
          className={
            "size-8 rounded-lg border border-border/80 bg-background " +
            "hover:bg-muted flex items-center justify-center transition-colors"
          }
        >
          <Plus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Xóa ${name}`}
          className={
            "size-8 rounded-lg text-muted-foreground hover:text-destructive " +
            "hover:bg-destructive/10 flex items-center justify-center " +
            "transition-colors ml-0.5"
          }
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * 1-tap Vietnamese cash denomination quick buttons allowing instant tendered
 * entry without manual typing during peak dining hours.
 */
export function PosQuickCashRow({
  exactAmount,
  currentValue,
  onSelectAmount,
}: {
  /** Exact unpaid total in VND. */
  readonly exactAmount: number;
  /** Currently entered cash tendered string. */
  readonly currentValue: string;
  /** Callback invoked with selected numeric VND amount. */
  readonly onSelectAmount: (amount: number) => void;
}): React.JSX.Element {
  const presets = [
    { label: "Đủ tiền", amount: exactAmount },
    { label: "200.000 Ä‘", amount: 200000 },
    { label: "500.000 Ä‘", amount: 500000 },
    { label: "1.000.000 Ä‘", amount: 1000000 },
  ] as const;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
      {presets.map((p) => {
        const isMatched = currentValue === String(p.amount);
        return (
          <button
            key={p.label}
            type="button"
            onClick={() => onSelectAmount(p.amount)}
            className={
              "h-9 px-2.5 rounded-xl border text-xs font-bold " +
              "whitespace-nowrap transition-all active:scale-95 cursor-pointer " +
              (isMatched
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border/80 bg-background hover:bg-muted text-foreground")
            }
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Consolidated itemized dish list displayed on the POS bill panel so staff can
 * confirm every served portion cleanly with diners before payment.
 */
export function PosBillItemsList({
  items,
}: {
  /** Consolidated active dish lines for the selected dining table. */
  readonly items: readonly ConsolidatedBillItem[];
}): React.JSX.Element {
  if (items.length === 0) {
    return (
      <p className="text-xs sm:text-sm text-muted-foreground py-2">
        Bàn chưa gọi món nào trong lượt phục vụ này.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span
        className={
          "text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        }
      >
        Chi tiết món bàn đã gọi ({items.length} loại)
      </span>
      <div
        className={
          "max-h-56 overflow-y-auto rounded-xl border border-border/70 " +
          "bg-muted/25 p-3 flex flex-col gap-2"
        }
      >
        {items.map((item) => (
          <div
            key={`${item.name}::${item.modifierName}::${item.unitPrice}`}
            className="flex items-start justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-start gap-2 min-w-0">
              <span
                className={
                  "px-1.5 py-0.5 rounded bg-background border border-border/70 " +
                  "font-extrabold tabular-nums text-xs shrink-0"
                }
              >
                {item.quantity}x
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-foreground truncate">
                  {item.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {item.modifierName}
                </span>
              </div>
            </div>
            <span className="font-bold text-foreground whitespace-nowrap">
              {formatVnd(item.lineTotal)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Spacious, print-ready consolidated receipt modal showing branch context,
 * payment timestamp, payment method, all dishes across rounds, voucher deduction,
 * and final paid total.
 */
export function PaymentReceiptDialog({
  open,
  onOpenChange,
  receiptId,
  branchName,
  tableNumber,
  paidAtLabel,
  paymentMethodLabel,
  roundCount,
  items,
  subtotalVnd,
  discountVnd,
  voucherCode,
  finalTotalVnd,
  onPrint,
}: {
  /** Controls modal visibility. */
  readonly open: boolean;
  /** Open state toggle callback. */
  readonly onOpenChange: (open: boolean) => void;
  /** Consolidated receipt code e.g. RCP-1001. */
  readonly receiptId: string;
  /** Branch display name. */
  readonly branchName: string;
  /** Table code e.g. B02. */
  readonly tableNumber: string;
  /** Formatted payment time e.g. 18:10. */
  readonly paidAtLabel: string;
  /** Payment channel display label. */
  readonly paymentMethodLabel: string;
  /** Number of paid rounds consolidated in receipt. */
  readonly roundCount: number;
  /** Aggregated line items across rounds. */
  readonly items: readonly ConsolidatedBillItem[];
  /** Pre-discount itemized subtotal formatted in VND. */
  readonly subtotalVnd: string;
  /** Optional voucher discount formatted in VND. */
  readonly discountVnd?: string;
  /** Optional promotional voucher code applied. */
  readonly voucherCode?: string | null;
  /** Final paid amount formatted in VND. */
  readonly finalTotalVnd: string;
  /** Trigger print callback. */
  readonly onPrint: () => void;
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6 sm:p-7 gap-5">
        <DialogHeader className="pr-8 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Receipt className="size-3.5" />
            <span>{branchName}</span>
          </div>
          <DialogTitle className="text-lg sm:text-xl font-extrabold">
            Biên nhận thanh toán · {receiptId}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm leading-relaxed">
            Bàn {tableNumber} · {paidAtLabel} · {paymentMethodLabel} (
            {roundCount} đợt gọi món)
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
          {items.map((item) => (
            <div
              key={`${item.name}::${item.modifierName}::${item.unitPrice}`}
              className="flex items-start justify-between gap-4 text-sm py-1"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-medium text-foreground">
                  {item.quantity}x {item.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.modifierName}
                </span>
              </div>
              <span className="font-semibold tabular-nums whitespace-nowrap">
                {formatVnd(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        <div
          className={
            "rounded-2xl border border-border/70 bg-muted/40 p-4 " +
            "flex flex-col gap-2 text-sm"
          }
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Tạm tính ({items.length} loại món)</span>
            <span className="tabular-nums font-medium text-foreground">
              {subtotalVnd}
            </span>
          </div>
          {discountVnd ? (
            <div
              className={
                "flex items-center justify-between text-emerald-700 " +
                "dark:text-emerald-400"
              }
            >
              <span>Giảm giá ({voucherCode ?? "Ưu đãi"})</span>
              <span className="tabular-nums font-semibold">-{discountVnd}</span>
            </div>
          ) : null}
          <Separator />
          <div className="flex items-center justify-between pt-0.5">
            <strong className="text-base font-bold text-foreground">
              Tổng thanh toán
            </strong>
            <strong className="text-lg sm:text-xl font-extrabold tabular-nums">
              {finalTotalVnd}
            </strong>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-3">
          <Button variant="outline" onClick={onPrint}>
            <Printer className="size-4" />
            In biên nhận
          </Button>
          <Button onClick={() => onOpenChange(false)}>Đóng</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Large, customer-ready QR display dialog rendering a scannable 280x280px SVG
 * QR code on a high-contrast white quiet-zone card without raw URL or dev clutter.
 */
export function QrDisplayModal({
  open,
  onOpenChange,
  branchName,
  tableNumber,
  qrValue,
  amountText,
  guideText,
  waitingText,
  actions,
}: {
  /** Controls dialog visibility. */
  readonly open: boolean;
  /** Open state toggle handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Active branch name. */
  readonly branchName: string;
  /** Table number label e.g. B04. */
  readonly tableNumber: string;
  /** Real scannable QR code payload. */
  readonly qrValue: string;
  /** Optional formatted payment amount displayed below the QR frame. */
  readonly amountText?: string;
  /** Crisp single-line instruction for the guest. */
  readonly guideText: string;
  /** Live webhook polling message with spinner shown below payment amount. */
  readonly waitingText?: string;
  /** Footer action buttons for staff control. */
  readonly actions: React.ReactNode;
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-6 sm:p-8 gap-5">
        <DialogHeader className="text-center items-center pr-6 space-y-1.5">
          <span className="text-xs sm:text-sm font-medium text-muted-foreground">
            {branchName}
          </span>
          <DialogTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Bàn {tableNumber}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground pt-0.5">
            {guideText}
          </DialogDescription>
        </DialogHeader>

        <div
          className={
            "mx-auto rounded-3xl border-2 border-border/80 bg-white " +
            "p-5 sm:p-6 shadow-sm flex items-center justify-center"
          }
        >
          {qrValue.length > 0 ? (
            <QRCodeSVG
              value={qrValue}
              size={280}
              level="M"
              bgColor="#ffffff"
              fgColor="#000000"
            />
          ) : (
            <div
              className={
                "size-70 flex items-center justify-center text-muted-foreground"
              }
            >
              <QrCode className="size-16" />
            </div>
          )}
        </div>

        {amountText || waitingText ? (
          <div className="flex flex-col items-center gap-2 text-center">
            {amountText ? (
              <strong className="text-2xl sm:text-3xl font-extrabold tabular-nums">
                {amountText}
              </strong>
            ) : null}
            {waitingText ? (
              <div
                className={
                  "inline-flex items-center gap-2 rounded-full border " +
                  "border-border/80 bg-muted/50 px-3.5 py-1.5 text-xs " +
                  "sm:text-sm font-medium text-muted-foreground"
                }
              >
                <Loader2 className="size-4 animate-spin text-foreground" />
                <span>{waitingText}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-3 sm:justify-center pt-1">
          {actions}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Clean 2-tab payment method switcher separating cash drawer settlement from
 * bank QR checkout inside the POS ticket.
 */
export function PosPaymentMethodTabs({
  method,
  onChange,
}: {
  /** Active POS settlement tab. */
  readonly method: "CASH" | "QR";
  /** Method switch callback. */
  readonly onChange: (method: "CASH" | "QR") => void;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted/70 p-1">
      <button
        type="button"
        onClick={() => onChange("CASH")}
        className={
          "h-10 rounded-lg text-xs sm:text-sm font-bold flex items-center " +
          "justify-center gap-2 transition-all cursor-pointer " +
          (method === "CASH"
            ? "bg-background text-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground")
        }
      >
        <Banknote className="size-4" />
        <span>Tiền mặt</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("QR")}
        className={
          "h-10 rounded-lg text-xs sm:text-sm font-bold flex items-center " +
          "justify-center gap-2 transition-all cursor-pointer " +
          (method === "QR"
            ? "bg-background text-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground")
        }
      >
        <QrCode className="size-4" />
        <span>Chuyển khoản QR</span>
      </button>
    </div>
  );
}

/** Balanced 2-column action container used for POS draft submit/discard pairs. */
export function PosActionPair({
  children,
}: {
  /** Two balanced action buttons. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-2.5 w-full [&>button]:w-full">
      {children}
    </div>
  );
}

/** Full-width footer action container for single-flow POS primary triggers. */
export function PosFullWidthAction({
  children,
}: {
  /** Single primary footer CTA button. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="w-full flex flex-col gap-2 [&>button]:w-full">
      {children}
    </div>
  );
}

/** Single quick-pick voucher entry displayed inside POS payment panel. */
export interface VoucherQuickPickItem {
  /** Uppercase voucher code e.g. LAU10. */
  readonly code: string;
  /** Concise discount badge label e.g. Giảm 10%. */
  readonly subtitle: string;
}

/**
 * Compact 1-tap quick-pick chip bar letting POS staff apply active public
 * vouchers without memorizing codes manually.
 */
export function VoucherQuickPickBar({
  items,
  selectedCode,
  onSelect,
}: {
  /** Active public vouchers eligible for current branch. */
  readonly items: readonly VoucherQuickPickItem[];
  /** Currently applied voucher code on POS ticket, or null. */
  readonly selectedCode: string | null;
  /** Callback invoked when staff clicks a voucher chip. */
  readonly onSelect: (code: string) => void;
}): React.JSX.Element | null {
  if (items.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="text-xs font-medium text-muted-foreground">
        Chọn nhanh:
      </span>
      {items.map((item) => {
        const isActive = selectedCode === item.code;
        const btnCls =
          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 " +
          "text-xs font-bold transition-colors cursor-pointer " +
          (isActive
            ? "border-primary bg-primary text-primary-foreground shadow-2xs"
            : "border-border bg-background hover:bg-muted text-foreground");
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => onSelect(item.code)}
            className={btnCls}
          >
            <Ticket className="size-3.5" />
            <span>{item.code}</span>
            <span className="font-normal opacity-80">· {item.subtitle}</span>
          </button>
        );
      })}
    </div>
  );
}
