import {
  ArrowRight,
  Minus,
  Plus,
  Receipt,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

import { VoucherSelectionRow } from "./CustomerCartUi";

/** Aggregated line item for dining table consolidated bill. */
export interface ConsolidatedBillItem {
  /** Dish title. */
  readonly name: string;
  /** Modifier choice label. */
  readonly modifierName: string;
  /** Unit price VND. */
  readonly unitPrice: number;
  /** Total portions consumed. */
  readonly quantity: number;
  /** Aggregated line total VND. */
  readonly lineTotal: number;
}

/** Comprehensive table session bill summary card aggregating all rounds. */
export function SessionBillCard({
  tableNumber,
  items,
  subtotalText,
  discountText,
  voucherCode,
  totalText,
  isPaid,
  onSelectVoucher,
  onCheckout,
  onViewReceipt,
}: {
  /** Table number label. */
  readonly tableNumber: string;
  /** Active session id. */
  readonly sessionId: string;
  /** Consolidated dish rows. */
  readonly items: readonly ConsolidatedBillItem[];
  /** Subtotal string. */
  readonly subtotalText: string;
  /** Optional discount string. */
  readonly discountText?: string;
  /** Optional voucher code applied. */
  readonly voucherCode?: string | null;
  /** Final total amount string. */
  readonly totalText: string;
  /** Payment completion flag. */
  readonly isPaid: boolean;
  /** Voucher selection trigger handler. */
  readonly onSelectVoucher?: () => void;
  /** Checkout handler. */
  readonly onCheckout?: () => void;
  /** Receipt view handler. */
  readonly onViewReceipt?: () => void;
}): React.JSX.Element {
  const statusBadgeCls = isPaid
    ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
    : "bg-amber-100 text-amber-950 border border-amber-300 font-bold";

  return (
    <div
      className={
        "border-border/90 bg-card rounded-2xl border-2 p-5 sm:p-6 " +
        "flex flex-col gap-5 shadow-xs"
      }
    >
      <div
        className={
          "border-border/60 flex items-center justify-between border-b pb-3"
        }
      >
        <div className="flex flex-col">
          <span
            className={
              "text-muted-foreground text-xs font-semibold " +
              "tracking-wider uppercase"
            }
          >
            Hóa đơn tổng hợp toàn tiệc
          </span>
          <h3 className="text-foreground text-lg font-bold sm:text-xl">
            Bàn {tableNumber}
          </h3>
        </div>
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-bold " + statusBadgeCls
          }
        >
          {isPaid ? "Đã thanh toán hoàn tất" : "Chưa thanh toán"}
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-muted-foreground text-xs font-semibold">
          Danh sách món đã gọi trong bữa ăn:
        </span>
        <div className="divide-border/40 flex flex-col divide-y">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between py-2 text-sm"
            >
              <div className="flex items-center gap-2">
                <span className="text-foreground min-w-[28px] font-bold">
                  {item.quantity}x
                </span>
                <span className="text-foreground">{item.name}</span>
                <span className="text-muted-foreground text-xs">
                  ({item.modifierName})
                </span>
              </div>
              <span className="text-foreground font-semibold">
                {item.lineTotal.toLocaleString("vi-VN")} đ
              </span>
            </div>
          ))}
        </div>
      </div>

      {onSelectVoucher && !isPaid ? (
        <VoucherSelectionRow
          appliedCode={voucherCode ?? null}
          discountAmountText={discountText}
          onClick={onSelectVoucher}
        />
      ) : null}

      <div
        className={
          "border-border/60 flex flex-col gap-1.5 border-t pt-3 text-sm"
        }
      >
        <div className="text-muted-foreground flex items-center justify-between">
          <span>Tạm tính toàn bàn</span>
          <span>{subtotalText}</span>
        </div>
        {discountText && voucherCode ? (
          <div className="text-primary flex items-center justify-between">
            <span>Ưu đãi áp dụng ({voucherCode})</span>
            <span>-{discountText}</span>
          </div>
        ) : null}
        <div
          className={
            "flex items-center justify-between text-base sm:text-lg " +
            "text-foreground pt-1 font-bold"
          }
        >
          <span>Tổng thanh toán toàn tiệc</span>
          <span className="text-primary">{totalText}</span>
        </div>
      </div>

      <div className="flex items-center justify-end pt-2">
        {!isPaid && onCheckout ? (
          <button
            type="button"
            onClick={onCheckout}
            className={
              "bg-primary w-full rounded-xl px-6 py-3 sm:w-auto " +
              "text-primary-foreground text-sm font-bold shadow-md " +
              "hover:bg-primary/90 transition-all active:scale-95"
            }
          >
            Thanh toán toàn bộ bàn · {totalText}
          </button>
        ) : null}
        {isPaid && onViewReceipt ? (
          <button
            type="button"
            onClick={onViewReceipt}
            className={
              "border-border w-full rounded-xl border px-5 py-2.5 sm:w-auto " +
              "bg-background text-foreground text-sm font-semibold " +
              "hover:bg-muted flex transition-all active:scale-95 " +
              "items-center gap-2"
            }
          >
            <Receipt className="size-4" />
            <span>Xem hóa đơn điện tử</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Balanced centered empty cart state with CTA back to menu. */
export function EmptyCartView({
  onExploreMenu,
}: {
  /** Handler to dismiss cart and return to menu. */
  readonly onExploreMenu: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex min-h-[50vh] flex-col items-center justify-center " +
        "gap-4 px-4 py-12 text-center"
      }
    >
      <div
        className={
          "bg-muted/60 border-border/60 size-24 rounded-full border " +
          "text-muted-foreground/80 flex items-center justify-center shadow-xs"
        }
      >
        <UtensilsCrossed className="size-10" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-foreground text-xl font-bold tracking-tight">
          Giỏ gọi món của bạn đang trống
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Hãy khám phá thực đơn lẩu đậm đà và các món nhúng tươi ngon đặc sắc để
          bắt đầu bữa tiệc tại bàn.
        </p>
      </div>
      <button
        type="button"
        onClick={onExploreMenu}
        className={
          "mt-2 inline-flex items-center gap-2 rounded-xl px-6 py-3 " +
          "bg-primary text-primary-foreground text-sm font-semibold " +
          "hover:bg-primary/90 shadow-md transition-all active:scale-95"
        }
      >
        <span>Khám phá thực đơn ngay</span>
        <ArrowRight className="size-4" />
      </button>
    </div>
  );
}

/** Customer custom preparation note text. */
export function PreparationNoteText({
  note,
}: {
  /** Note message. */
  readonly note: string;
}): React.JSX.Element {
  return (
    <span className="text-xs text-amber-600 italic dark:text-amber-400">
      {" "}
      · Ghi chú: {note}
    </span>
  );
}

/**
 * Large cart item row with dish photo, info, modifier badge, stepper, and
 * subtotal.
 */
export function CartItemCard({
  name,
  modifierName,
  note,
  unitPriceText,
  totalPriceText,
  quantity,
  onDecrease,
  onIncrease,
  onRemove,
  imageUrl,
}: {
  /** Dish title. */
  readonly name: string;
  /** Modifier choice label. */
  readonly modifierName: string;
  /** Optional custom preparation note. */
  readonly note?: string;
  /** Base price text. */
  readonly unitPriceText: string;
  /** Line total price text. */
  readonly totalPriceText: string;
  /** Selected portion count. */
  readonly quantity: number;
  /** Decrement callback. */
  readonly onDecrease: () => void;
  /** Increment callback. */
  readonly onIncrease: () => void;
  /** Remove item callback. */
  readonly onRemove: () => void;
  /** Optional dish food photography image URL. */
  readonly imageUrl?: string;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-card rounded-2xl border p-3.5 sm:p-4 " +
        "flex flex-col gap-3 shadow-xs"
      }
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className={
              "size-20 shrink-0 rounded-xl object-cover sm:size-24 " +
              "border-border/60 bg-muted/30 border"
            }
            loading="lazy"
          />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={
                "text-foreground line-clamp-2 text-base leading-snug font-bold"
              }
            >
              {name}
            </h4>
            <button
              type="button"
              onClick={onRemove}
              className={
                "flex size-8 shrink-0 items-center justify-center rounded-lg " +
                "text-muted-foreground hover:text-destructive " +
                "hover:bg-destructive/10 transition-colors"
              }
              aria-label="Xóa món"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                "bg-secondary/80 rounded-md px-2 py-0.5 text-xs " +
                "text-secondary-foreground border-border/50 border font-semibold"
              }
            >
              {modifierName}
            </span>
            <span className="text-muted-foreground text-xs">
              {unitPriceText} / phần
            </span>
          </div>
          {note && note.length > 0 && (
            <p
              className={
                "text-xs text-amber-700 italic dark:text-amber-400 " +
                "rounded-md border bg-amber-500/10 px-2.5 py-1 " +
                "mt-1 line-clamp-2 border-amber-500/20"
              }
            >
              Ghi chú: {note}
            </p>
          )}
        </div>
      </div>

      <div className="border-border/40 flex items-center justify-between border-t pt-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrease}
            className={
              "border-border bg-background size-9 rounded-lg border " +
              "hover:bg-muted flex items-center justify-center font-bold " +
              "transition-all active:scale-95"
            }
            aria-label="Giảm"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[36px] text-center text-base font-bold">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            className={
              "border-border bg-background size-9 rounded-lg border " +
              "hover:bg-muted flex items-center justify-center font-bold " +
              "transition-all active:scale-95"
            }
            aria-label="Tăng"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <span className="text-foreground text-base font-bold sm:text-lg">
          {totalPriceText}
        </span>
      </div>
    </div>
  );
}
