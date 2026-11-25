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



import {
  DialogContent,
} from "@/components/ui/dialog";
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
        "fixed inset-0 z-50 flex flex-col h-screen w-screen " +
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
        "w-full px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border/80 " +
        "bg-card/95 backdrop-blur-md"
      }
    >
      <div
        className={
          "max-w-4xl mx-auto w-full flex items-center justify-between"
        }
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className={
              "size-9 rounded-xl border border-border/80 bg-background " +
              "flex items-center justify-center text-foreground " +
              "hover:bg-muted active:scale-95 transition-all shadow-xs"
            }
            aria-label="Quay lại thực đơn"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Giỏ gọi món
              </h2>
              {tableNumber ? (
                <span
                  className={
                    "px-2 py-0.5 rounded-md bg-secondary " +
                    "text-secondary-foreground text-xs font-semibold"
                  }
                >
                  Bàn {tableNumber}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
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
              "text-xs text-muted-foreground hover:text-destructive " +
              "hover:underline transition-colors px-2 py-1 font-medium"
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
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-4xl mx-auto w-full flex flex-col gap-6">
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
        "w-full px-4 sm:px-8 py-4 sm:py-5 border-t border-border/80 " +
        "bg-background/95 backdrop-blur-md"
      }
    >
      <div className="max-w-4xl mx-auto w-full">
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={
            "w-full h-14 rounded-2xl bg-primary text-primary-foreground " +
            "font-bold text-base shadow-lg hover:bg-primary/90 " +
            "disabled:opacity-50 disabled:cursor-not-allowed " +
            "active:scale-[0.99] transition-all flex items-center " +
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
        "w-full py-3.5 px-4 rounded-xl border border-border/80 " +
        "bg-secondary/30 text-foreground hover:bg-secondary/60 " +
        "font-semibold text-sm flex items-center justify-center " +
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
        "p-3.5 sm:p-4 rounded-xl border border-border/80 bg-card " +
        "hover:bg-muted/40 cursor-pointer flex items-center justify-between " +
        "gap-3 transition-colors"
      }
    >
      <div className="flex items-center gap-2.5">
        <Ticket className="size-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">
          Mã ưu đãi / Khuyến mãi
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-semibold">
        {appliedCode ? (
          <span
            className={
              "px-2.5 py-1 rounded-md bg-primary/10 text-primary " +
              "border border-primary/20 flex items-center gap-1"
            }
          >
            {appliedCode}
            {discountAmountText ? ` · -${discountAmountText}` : ""}
            {" "}Thay đổi →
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
        "w-full sm:max-w-2xl md:max-w-3xl max-h-[90vh] overflow-y-auto " +
        "p-6 sm:p-8 rounded-3xl gap-6"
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
        "flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      }
    >
      <div className="flex-1">
        <InputGroup className="h-11 rounded-xl">
          <InputGroupAddon>
            <Ticket className="size-4 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Nhập mã ưu đãi..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={
              "text-sm font-semibold uppercase tracking-wide " +
              "placeholder:normal-case placeholder:font-normal " +
              "placeholder:tracking-normal"
            }
          />
        </InputGroup>
      </div>
      <button
        type="button"
        onClick={onApply}
        className={
          "h-11 px-6 rounded-xl bg-primary text-primary-foreground " +
          "font-bold text-sm hover:bg-primary/90 active:scale-95 " +
          "transition-all shrink-0 shadow-xs cursor-pointer"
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
        "p-4 sm:p-5 rounded-2xl border-2 " +
        borderCls +
        " flex items-center justify-between gap-4 transition-all select-none"
      }
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          className={
            "size-10 sm:size-11 rounded-xl flex items-center justify-center " +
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

        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={
                "font-black text-base sm:text-lg text-foreground " +
                "tracking-wide font-mono"
              }
            >
              {code}
            </span>
            <span
              className={
                "px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-extrabold " +
                (isSelected
                  ? "bg-emerald-500/15 text-emerald-700 " +
                    "dark:text-emerald-400 border border-emerald-500/30"
                  : "bg-primary/10 text-primary border border-primary/20")
              }
            >
              {discountText}
            </span>
          </div>
          <p className="text-sm font-semibold text-foreground/90 line-clamp-1">
            {campaignName}
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {conditionText}
          </p>
          {!isEligible && missingAmountText ? (
            <p
              className={
                "text-xs sm:text-sm text-amber-600 dark:text-amber-400 " +
                "font-semibold mt-0.5"
              }
            >
              Cần thêm {missingAmountText} để dùng mã này
            </p>
          ) : null}
        </div>
      </div>

      <div className="shrink-0 flex items-center justify-center pl-2">
        {isSelected ? (
          <div
            className={
              "size-8 rounded-full bg-emerald-500 text-white flex " +
              "items-center justify-center shadow-xs ring-4 ring-emerald-500/20"
            }
          >
            <Check className="size-5 stroke-[2.5]" />
          </div>
        ) : isEligible ? (
          <div
            className={
              "size-8 rounded-full border-2 border-border/80 bg-background " +
              "hover:border-primary transition-all"
            }
          />
        ) : (
          <div
            className={
              "size-8 rounded-full border border-border/40 bg-muted/40 opacity-40"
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
        "rounded-2xl border-2 border-border/90 bg-card p-5 sm:p-6 " +
        "flex flex-col gap-5 shadow-xs"
      }
    >
      <div
        className={
          "flex items-center justify-between pb-3 border-b border-border/60"
        }
      >
        <div className="flex flex-col">
          <span
            className={
              "text-xs font-semibold text-muted-foreground " +
              "uppercase tracking-wider"
            }
          >
            Hóa đơn tổng hợp toàn tiệc
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-foreground">
            Bàn {tableNumber}
          </h3>
        </div>
        <span className={"px-3 py-1 rounded-full text-xs font-bold " + statusBadgeCls}>
          {isPaid ? "Đã thanh toán hoàn tất" : "Chưa thanh toán"}
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-muted-foreground">
          Danh sách món đã gọi trong bữa ăn:
        </span>
        <div className="flex flex-col divide-y divide-border/40">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="py-2 flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground min-w-[28px]">
                  {item.quantity}x
                </span>
                <span className="text-foreground">{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  ({item.modifierName})
                </span>
              </div>
              <span className="font-semibold text-foreground">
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
          "pt-3 border-t border-border/60 flex flex-col gap-1.5 text-sm"
        }
      >
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Tạm tính toàn bàn</span>
          <span>{subtotalText}</span>
        </div>
        {discountText && voucherCode ? (
          <div className="flex items-center justify-between text-primary">
            <span>Ưu đãi áp dụng ({voucherCode})</span>
            <span>-{discountText}</span>
          </div>
        ) : null}
        <div
          className={
            "flex items-center justify-between text-base sm:text-lg " +
            "font-bold text-foreground pt-1"
          }
        >
          <span>Tổng thanh toán toàn tiệc</span>
          <span className="text-primary">{totalText}</span>
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end">
        {!isPaid && onCheckout ? (
          <button
            type="button"
            onClick={onCheckout}
            className={
              "w-full sm:w-auto px-6 py-3 rounded-xl bg-primary " +
              "text-primary-foreground font-bold text-sm shadow-md " +
              "hover:bg-primary/90 active:scale-95 transition-all"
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
              "w-full sm:w-auto px-5 py-2.5 rounded-xl border border-border " +
              "bg-background text-foreground font-semibold text-sm " +
              "hover:bg-muted active:scale-95 transition-all flex " +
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
        "min-h-[50vh] flex flex-col items-center justify-center " +
        "text-center gap-4 py-12 px-4"
      }
    >
      <div
        className={
          "size-24 rounded-full bg-muted/60 border border-border/60 " +
          "flex items-center justify-center text-muted-foreground/80 shadow-xs"
        }
      >
        <UtensilsCrossed className="size-10" />
      </div>
      <div className="flex flex-col gap-1.5 max-w-md">
        <h3 className="text-xl font-bold text-foreground tracking-tight">
          Giỏ gọi món của bạn đang trống
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Hãy khám phá thực đơn lẩu đậm đà và các món
          nhúng tươi ngon đặc sắc
          để bắt đầu bữa tiệc tại bàn.
        </p>
      </div>
      <button
        type="button"
        onClick={onExploreMenu}
        className={
          "mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-xl " +
          "bg-primary text-primary-foreground font-semibold text-sm " +
          "shadow-md hover:bg-primary/90 active:scale-95 transition-all"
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
    <span className="text-xs text-amber-600 dark:text-amber-400 italic">
      {" "}· Ghi chú: {note}
    </span>
  );
}

/** Large cart item row with dish photo, info, modifier badge, stepper, and subtotal. */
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
        "rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 " +
        "flex flex-col gap-3 shadow-xs"
      }
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className={
              "size-20 sm:size-24 rounded-xl object-cover shrink-0 " +
              "border border-border/60 bg-muted/30"
            }
            loading="lazy"
          />
        ) : null}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={
                "text-base font-bold text-foreground leading-snug line-clamp-2"
              }
            >
              {name}
            </h4>
            <button
              type="button"
              onClick={onRemove}
              className={
                "size-8 rounded-lg flex items-center justify-center shrink-0 " +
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
                "rounded-md bg-secondary/80 px-2 py-0.5 text-xs " +
                "font-semibold text-secondary-foreground border border-border/50"
              }
            >
              {modifierName}
            </span>
            <span className="text-xs text-muted-foreground">
              {unitPriceText} / phần
            </span>
          </div>
          {note && note.length > 0 && (
            <p
              className={
                "text-xs text-amber-700 dark:text-amber-400 italic " +
                "bg-amber-500/10 px-2.5 py-1 rounded-md border " +
                "border-amber-500/20 mt-1 line-clamp-2"
              }
            >
              Ghi chú: {note}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border/40">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrease}
            className={
              "size-9 rounded-lg border border-border bg-background " +
              "flex items-center justify-center font-bold hover:bg-muted " +
              "active:scale-95 transition-all"
            }
            aria-label="Giảm"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[36px] text-center font-bold text-base">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            className={
              "size-9 rounded-lg border border-border bg-background " +
              "flex items-center justify-center font-bold hover:bg-muted " +
              "active:scale-95 transition-all"
            }
            aria-label="TÄƒng"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <span className="text-base sm:text-lg font-bold text-foreground">
          {totalPriceText}
        </span>
      </div>
    </div>
  );
}
