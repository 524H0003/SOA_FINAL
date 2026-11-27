import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  Receipt,
  Ticket,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

import { DialogContent } from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";

/** Full-page dining cart view occupying 100% of the browser window. */
export function FullPageCartView({
  open,
  children,
}: {
  /** Visibility toggle. */
  readonly open: boolean;
  /** Full-page cart content. */
  readonly children: React.ReactNode;
}): React.JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={
        "fixed inset-0 z-50 flex h-screen w-screen flex-col " +
        "bg-background text-foreground overflow-hidden " +
        "animate-in fade-in duration-150"
      }
    >
      {children}
    </div>
  );
}

/** Aligned header of the full-page dining cart view matching body container. */
export function FullPageCartHeader({
  tableNumber,
  itemCount,
  onClose,
  onClearCart,
}: {
  /** Active table number. */
  readonly tableNumber?: string;
  /** Number of unique dishes in cart. */
  readonly itemCount: number;
  /** Return to menu callback. */
  readonly onClose: () => void;
  /** Optional handler to clear entire cart. */
  readonly onClearCart?: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 w-full border-b px-4 py-3.5 sm:px-6 sm:py-4 " +
        "bg-card/95 backdrop-blur-md"
      }
    >
      <div
        className={"mx-auto flex w-full max-w-4xl items-center justify-between"}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className={
              "border-border/80 bg-background size-9 rounded-xl border " +
              "text-foreground flex items-center justify-center " +
              "hover:bg-muted shadow-xs transition-all active:scale-95"
            }
            aria-label="Quay lại thực đơn"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight sm:text-lg">
                Giỏ gọi món
              </h2>
              {tableNumber ? (
                <span
                  className={
                    "bg-secondary rounded-md px-2 py-0.5 " +
                    "text-secondary-foreground text-xs font-semibold"
                  }
                >
                  Bàn {tableNumber}
                </span>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs">
              {itemCount > 0
                ? `${itemCount} món đã chọn gửi bếp`
                : "Chưa có món ăn nào trong giỏ"}
            </p>
          </div>
        </div>

        {itemCount > 0 && onClearCart ? (
          <button
            type="button"
            onClick={onClearCart}
            className={
              "text-muted-foreground hover:text-destructive text-xs " +
              "px-2 py-1 font-medium transition-colors hover:underline"
            }
          >
            Xóa tất cả
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Central scrollable container for the full-page dining cart. */
export function FullPageCartBody({
  children,
}: {
  /** Linear content sections. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {children}
      </div>
    </div>
  );
}

/** Full-width sticky checkout footer bar spanning bottom of full-page cart. */
export function FullPageCartFooter({
  primaryText,
  disabled,
  onClick,
}: {
  /** Action button title with total price. */
  readonly primaryText: string;
  /** Disabled state when cart is empty. */
  readonly disabled?: boolean;
  /** Submission click handler. */
  readonly onClick: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 w-full border-t px-4 py-4 sm:px-8 sm:py-5 " +
        "bg-background/95 backdrop-blur-md"
      }
    >
      <div className="mx-auto w-full max-w-4xl">
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={
            "bg-primary text-primary-foreground h-14 w-full rounded-2xl " +
            "hover:bg-primary/90 text-base font-bold shadow-lg " +
            "disabled:cursor-not-allowed disabled:opacity-50 " +
            "flex items-center transition-all active:scale-[0.99] " +
            "justify-center gap-2"
          }
        >
          {primaryText}
        </button>
      </div>
    </div>
  );
}

/** Button allowing diner to return to menu to add more items. */
export function AddMoreDishesButton({
  onClick,
}: {
  /** Return to menu callback. */
  readonly onClick: () => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "border-border/80 w-full rounded-xl border px-4 py-3.5 " +
        "bg-secondary/30 text-foreground hover:bg-secondary/60 " +
        "flex items-center justify-center text-sm font-semibold " +
        "gap-2 transition-all active:scale-[0.99]"
      }
    >
      <Plus className="size-4" />
      <span>Thêm món nhúng hoặc nước lẩu khác</span>
    </button>
  );
}

/** Single-line voucher trigger inside cart showing status and opening picker. */
export function VoucherSelectionRow({
  appliedCode,
  discountAmountText,
  onClick,
}: {
  /** Applied voucher code or null. */
  readonly appliedCode: string | null;
  /** Formatted discount amount text or empty. */
  readonly discountAmountText?: string;
  /** Click handler to open voucher picker modal. */
  readonly onClick: () => void;
}): React.JSX.Element {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onClick();
        }
      }}
      className={
        "border-border/80 bg-card rounded-xl border p-3.5 sm:p-4 " +
        "hover:bg-muted/40 flex cursor-pointer items-center justify-between " +
        "gap-3 transition-colors"
      }
    >
      <div className="flex items-center gap-2.5">
        <Ticket className="text-muted-foreground size-4" />
        <span className="text-foreground text-sm font-semibold">
          Mã ưu đãi / Khuyến mãi
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-semibold">
        {appliedCode ? (
          <span
            className={
              "bg-primary/10 text-primary rounded-md px-2.5 py-1 " +
              "border-primary/20 flex items-center gap-1 border"
            }
          >
            {appliedCode}
            {discountAmountText ? ` · -${discountAmountText}` : ""} Thay đổi →
          </span>
        ) : (
          <span className="text-primary hover:underline">
            Chọn hoặc nhập mã →
          </span>
        )}
      </div>
    </div>
  );
}

/** Large spacious dialog content container for voucher selection. */
export function SpaciousVoucherDialogContent({
  children,
}: {
  /** Modal body content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <DialogContent
      className={
        "max-h-[90vh] w-full overflow-y-auto sm:max-w-2xl md:max-w-3xl " +
        "gap-6 rounded-3xl p-6 sm:p-8"
      }
    >
      {children}
    </DialogContent>
  );
}

/** Prominent full-width voucher coupon input row with embedded submit button. */
export function VoucherInputRow({
  value,
  onChange,
  onApply,
}: {
  /** Typed voucher coupon code. */
  readonly value: string;
  /** Text change handler. */
  readonly onChange: (text: string) => void;
  /** Coupon apply click handler. */
  readonly onApply: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex flex-col items-stretch gap-3 sm:flex-row sm:items-center"
      }
    >
      <div className="flex-1">
        <InputGroup className="h-11 rounded-xl">
          <InputGroupAddon>
            <Ticket className="text-muted-foreground size-4" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Nhập mã ưu đãi..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={
              "text-sm font-semibold tracking-wide uppercase " +
              "placeholder:font-normal placeholder:normal-case " +
              "placeholder:tracking-normal"
            }
          />
        </InputGroup>
      </div>
      <button
        type="button"
        onClick={onApply}
        className={
          "bg-primary text-primary-foreground h-11 rounded-xl px-6 " +
          "hover:bg-primary/90 text-sm font-bold active:scale-95 " +
          "shrink-0 cursor-pointer shadow-xs transition-all"
        }
      >
        Áp dụng
      </button>
    </div>
  );
}

/** Ticket card representing a single promotional voucher. */
export function VoucherTicketCard({
  code,
  campaignName,
  conditionText,
  discountText,
  isEligible,
  isSelected,
  missingAmountText,
  onApply,
}: {
  /** Voucher uppercase code. */
  readonly code: string;
  /** Promotional campaign title. */
  readonly campaignName: string;
  /** Condition explanation. */
  readonly conditionText: string;
  /** Human-readable discount amount text. */
  readonly discountText: string;
  /** Whether current cart meets min order value. */
  readonly isEligible: boolean;
  /** Whether this voucher is currently applied. */
  readonly isSelected: boolean;
  /** Missing VND amount text when not eligible. */
  readonly missingAmountText?: string;
  /** Apply callback. */
  readonly onApply: () => void;
}): React.JSX.Element {
  const borderCls = isSelected
    ? "border-emerald-500 bg-emerald-500/5 ring-2 ring-emerald-500/20 shadow-xs"
    : isEligible
      ? "border-border/80 bg-card hover:border-primary/60 hover:bg-muted/30 " +
        "cursor-pointer"
      : "border-border/40 bg-muted/20 opacity-60 cursor-not-allowed";

  return (
    <div
      role="button"
      tabIndex={isEligible ? 0 : -1}
      onClick={isEligible ? onApply : undefined}
      onKeyDown={(e) => {
        if (isEligible && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onApply();
        }
      }}
      className={
        "rounded-2xl border-2 p-4 sm:p-5 " +
        borderCls +
        " flex items-center justify-between gap-4 transition-all select-none"
      }
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={
            "flex size-10 items-center justify-center rounded-xl sm:size-11 " +
            "shrink-0 " +
            (isSelected
              ? "bg-emerald-500 text-white shadow-xs"
              : isEligible
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground")
          }
        >
          <Ticket className="size-5" />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={
                "text-foreground text-base font-black sm:text-lg " +
                "font-mono tracking-wide"
              }
            >
              {code}
            </span>
            <span
              className={
                "rounded-lg px-2.5 py-0.5 text-xs font-extrabold sm:text-sm " +
                (isSelected
                  ? "bg-emerald-500/15 text-emerald-700 " +
                    "border border-emerald-500/30 dark:text-emerald-400"
                  : "bg-primary/10 text-primary border-primary/20 border")
              }
            >
              {discountText}
            </span>
          </div>
          <p className="text-foreground/90 line-clamp-1 text-sm font-semibold">
            {campaignName}
          </p>
          <p className="text-muted-foreground text-xs sm:text-sm">
            {conditionText}
          </p>
          {!isEligible && missingAmountText ? (
            <p
              className={
                "text-xs text-amber-600 sm:text-sm dark:text-amber-400 " +
                "mt-0.5 font-semibold"
              }
            >
              Cần thêm {missingAmountText} để dùng mã này
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-center pl-2">
        {isSelected ? (
          <div
            className={
              "flex size-8 rounded-full bg-emerald-500 text-white " +
              "items-center justify-center shadow-xs ring-4 ring-emerald-500/20"
            }
          >
            <Check className="size-5 stroke-[2.5]" />
          </div>
        ) : isEligible ? (
          <div
            className={
              "border-border/80 bg-background size-8 rounded-full border-2 " +
              "hover:border-primary transition-all"
            }
          />
        ) : (
          <div
            className={
              "border-border/40 bg-muted/40 size-8 rounded-full border opacity-40"
            }
          />
        )}
      </div>
    </div>
  );
}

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
                {item.lineTotal.toLocaleString("vi-VN")} Ä‘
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
            aria-label="TÄƒng"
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
