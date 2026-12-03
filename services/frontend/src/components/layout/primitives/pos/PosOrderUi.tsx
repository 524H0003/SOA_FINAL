import {
  Minus,
  Plus,
  Soup,
  Trash2,
} from "lucide-react";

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
          aria-label={`Tăng ${name}`}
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
    { label: "200.000 đ", amount: 200000 },
    { label: "500.000 đ", amount: 500000 },
    { label: "1.000.000 đ", amount: 1000000 },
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