import { Minus, Plus, Search, Soup, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

/** Horizontal 1-tap switcher displaying all currently occupied dining tables. */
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

/** Spacious POS menu item tile with customization surface and quick-add CTA. */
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
        "border-border/80 bg-card rounded-2xl border p-3.5 sm:p-4 " +
        "hover:border-primary/40 flex items-center gap-3.5 transition-all " +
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
          "flex min-w-0 flex-1 items-center gap-3.5 " +
          (canCustom ? "cursor-pointer" : "")
        }
      >
        <div
          className={
            "bg-muted size-16 shrink-0 overflow-hidden rounded-xl sm:size-18 " +
            "border-border/50 flex items-center justify-center border"
          }
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <Soup className="text-muted-foreground size-6" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <strong className="text-foreground truncate text-sm font-bold sm:text-base">
            {name}
          </strong>
          <span className="text-muted-foreground truncate text-xs">
            {category}
          </span>
          <span className="text-foreground text-sm font-extrabold sm:text-base">
            {priceText}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {draftQty > 0 ? (
          <span
            className={
              "bg-primary text-primary-foreground rounded-lg px-2.5 py-1 " +
              "text-xs font-extrabold tabular-nums"
            }
          >
            ×{draftQty}
          </span>
        ) : null}
        {readOnly ? (
          !isAvailable ? (
            <span className="text-muted-foreground text-xs font-medium">
              Hết
            </span>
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

/** Editable POS draft order line with compact stepper buttons and delete. */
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
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="text-foreground truncate text-sm font-bold">
          {name}
        </strong>
        <span className="text-muted-foreground text-xs">
          {modifierName} · {lineTotalText}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onDecrease}
          aria-label={`Giảm ${name}`}
          className={
            "border-border/80 bg-background size-8 rounded-lg border " +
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
          aria-label={`Tăng ${name}`}
          className={
            "border-border/80 bg-background size-8 rounded-lg border " +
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
            "text-muted-foreground hover:text-destructive size-8 rounded-lg " +
            "hover:bg-destructive/10 flex items-center justify-center " +
            "ml-0.5 transition-colors"
          }
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
