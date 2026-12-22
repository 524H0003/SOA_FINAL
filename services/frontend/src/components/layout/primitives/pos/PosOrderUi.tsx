import { Minus, Plus, Soup, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { formatVnd } from "@/src/utils/formatters";
import type { ConsolidatedBillItem } from "../CustomerCartUi";

/** Dish tile for the POS menu grid with quantity and customization actions. */
export function PosDishTile({
  name,
  category,
  priceText,
  imageUrl,
  isAvailable,
  availabilityLabel,
  availabilityTone,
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
  /** Optional ZONE servings status label shown below price. */
  readonly availabilityLabel?: string;
  /** Tone highlighting ZONE stock status ("ok" | "low" | "out"). */
  readonly availabilityTone?: "ok" | "low" | "out";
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
          {availabilityLabel ? (
            <span
              className={
                "truncate text-[11px] font-medium " +
                (availabilityTone === "out"
                  ? "text-destructive"
                  : availabilityTone === "low"
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-700 dark:text-emerald-400")
              }
            >
              {availabilityLabel}
            </span>
          ) : null}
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
  void exactAmount;
  const presets = [
    { label: "100.000 đ", amount: 100000 },
    { label: "200.000 đ", amount: 200000 },
    { label: "500.000 đ", amount: 500000 },
    { label: "1.000.000 đ", amount: 1000000 },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
      {presets.map((p) => {
        const isMatched = currentValue === String(p.amount);
        return (
          <button
            key={p.label}
            type="button"
            onClick={() => onSelectAmount(isMatched ? 0 : p.amount)}
            className={
              "h-9 rounded-xl border px-2.5 text-xs font-bold " +
              "cursor-pointer whitespace-nowrap transition-all active:scale-95 " +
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
      <p className="text-muted-foreground py-2 text-xs sm:text-sm">
        Bàn chưa gọi món nào trong lượt phục vụ này.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span
        className={
          "text-muted-foreground text-xs font-semibold tracking-wider uppercase"
        }
      >
        Món đã gọi
      </span>
      <div
        className={
          "border-border/70 max-h-56 overflow-y-auto rounded-xl border " +
          "bg-muted/25 flex flex-col gap-2 p-3"
        }
      >
        {items.map((item) => (
          <div
            key={`${item.name}::${item.modifierName}::${item.unitPrice}`}
            className="flex items-start justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex min-w-0 items-start gap-2">
              <span
                className={
                  "bg-background border-border/70 rounded border px-1.5 py-0.5 " +
                  "shrink-0 text-xs font-extrabold tabular-nums"
                }
              >
                {item.quantity}x
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="text-foreground truncate font-semibold">
                  {item.name}
                </span>
                <span className="text-muted-foreground text-[11px]">
                  {item.modifierName}
                </span>
              </div>
            </div>
            <span className="text-foreground font-bold whitespace-nowrap">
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
 * payment timestamp, payment method, all dishes across rounds, voucher
 * deduction, and final paid total.
 */
