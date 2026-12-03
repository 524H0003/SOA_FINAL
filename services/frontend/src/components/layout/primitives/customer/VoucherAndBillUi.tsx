import {
  Check,
  Receipt,
  Ticket,
} from "lucide-react";



import {
  DialogContent,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";



/** Voucher row showing the applied code and discount, opening the picker. */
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
        {isPaid ? (
          <span
            className={
              "px-3 py-1 rounded-full text-xs font-bold " +
              "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
            }
          >
            Đã thanh toán hoàn tất
          </span>
        ) : null}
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