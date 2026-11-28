import { Check, Receipt, Ticket } from "lucide-react";

import { DialogContent } from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";

/** Renders a voucher selection row. */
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
        {isPaid ? (
          <span
            className={
              "rounded-full px-3 py-1 text-xs font-bold " +
              "border border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
            }
          >
            Đã thanh toán hoàn tất
          </span>
        ) : null}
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
