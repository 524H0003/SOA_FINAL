import {
  Banknote,
  CheckCircle2,
  Printer,
  QrCode,
  Ticket,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


import { Separator } from "@/components/ui/separator";


import { formatVnd } from "@/src/utils/formatters";
import type { ConsolidatedBillItem } from "../CustomerCartUi";

/** Receipt dialog shown after a POS round or full bill is paid. */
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
      <DialogContent
        className={
          "sm:max-w-lg p-8 sm:p-10 gap-6 " +
          "print:shadow-none print:border-none"
        }
      >
        {/* Screen view: clean centered payment success confirmation */}
        <div className="flex flex-col items-center text-center gap-5 pt-2 print:hidden">
          <div
            className={
              "size-24 rounded-full bg-emerald-500/10 flex items-center " +
              "justify-center"
            }
          >
            <CheckCircle2 className="size-14 text-emerald-600" />
          </div>
          <DialogHeader className="space-y-2 items-center text-center sm:text-center">
            <DialogTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Thanh toán thành công!
            </DialogTitle>
            <strong className="text-4xl sm:text-5xl font-black tabular-nums pt-1">
              {finalTotalVnd}
            </strong>
            <DialogDescription className="text-xs sm:text-sm pt-1">
              Bàn {tableNumber} · Mã biên nhận {receiptId} · {paymentMethodLabel}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="w-full sm:justify-center pt-2">
            <Button size="lg" variant="outline" onClick={onPrint}>
              <Printer className="size-4" />
              In hóa đơn
            </Button>
          </DialogFooter>
        </div>

        {/* Print-only view: 80mm thermal bill */}
        <div
          data-printable-receipt="true"
          className="hidden print:flex flex-col gap-3 text-foreground"
        >
          <div
            className={
              "space-y-1 text-center border-b border-dashed border-border pb-3"
            }
          >
            <div className="text-xs font-semibold uppercase tracking-wide">
              {branchName}
            </div>
            <div className="text-base font-extrabold uppercase">
              Hóa đơn thanh toán · {receiptId}
            </div>
            <div className="text-xs">
              Bàn {tableNumber} · {paidAtLabel} · {paymentMethodLabel} (
              {roundCount} đợt)
            </div>
          </div>

          <div className="space-y-2">
            <div
              className={
                "flex items-center justify-between text-[11px] font-semibold " +
                "uppercase border-b border-dashed border-border pb-1"
              }
            >
              <span>Món gọi</span>
              <span>Thành tiền</span>
            </div>
            {items.map((item) => (
              <div
                key={`${item.name}::${item.modifierName}::${item.unitPrice}`}
                className="flex items-start justify-between gap-3 text-sm py-0.5"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-medium">
                    {item.quantity}× {item.name}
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
              "border-t border-dashed border-border pt-3 " +
              "flex flex-col gap-1.5 text-sm"
            }
          >
            <div className="flex items-center justify-between">
              <span>Tạm tính</span>
              <span className="tabular-nums font-medium">{subtotalVnd}</span>
            </div>
            {discountVnd ? (
              <div className="flex items-center justify-between">
                <span>Giảm giá ({voucherCode ?? "Ưu đãi"})</span>
                <span className="tabular-nums font-semibold">-{discountVnd}</span>
              </div>
            ) : null}
            <Separator className="my-1" />
            <div className="flex items-center justify-between">
              <strong className="text-base font-bold uppercase">
                Tổng thanh toán
              </strong>
              <strong className="text-lg font-extrabold tabular-nums">
                {finalTotalVnd}
              </strong>
            </div>
          </div>

          <p className="text-center text-xs border-t border-dashed border-border pt-2.5">
            Cảm ơn Quý khách và hẹn gặp lại!
          </p>
        </div>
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
  qrImageUrl,
  amountText,
  guideText,
  isConfirming = false,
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
  /** Optional real VietQR image URL returned by payment-service. */
  readonly qrImageUrl?: string;
  /** Optional formatted payment amount displayed below the QR frame. */
  readonly amountText?: string;
  /** Crisp single-line instruction for the guest. */
  readonly guideText: string;
  /** Switches QR view to modern pulsing confirmation loader. */
  readonly isConfirming?: boolean;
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
            {isConfirming
              ? "Đang xác nhận giao dịch chuyển khoản..."
              : guideText}
          </DialogDescription>
        </DialogHeader>

        {isConfirming ? (
          <div
            className={
              "mx-auto w-full max-w-sm min-h-[300px] rounded-3xl border " +
              "border-border/80 bg-muted/30 flex flex-col items-center " +
              "justify-center gap-6 p-8 text-center"
            }
          >
            <div className="relative flex items-center justify-center">
              <span
                className={
                  "absolute size-28 rounded-full bg-emerald-500/20 animate-ping"
                }
              />
              <span
                className={
                  "relative size-20 rounded-full bg-emerald-500/15 border " +
                  "border-emerald-500/30 flex items-center justify-center"
                }
              >
                <QrCode className="size-9 text-emerald-600 animate-pulse" />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={
                  "size-2.5 rounded-full bg-emerald-600 animate-bounce " +
                  "[animation-delay:-0.3s]"
                }
              />
              <span
                className={
                  "size-2.5 rounded-full bg-emerald-600 animate-bounce " +
                  "[animation-delay:-0.15s]"
                }
              />
              <span className="size-2.5 rounded-full bg-emerald-600 animate-bounce" />
            </div>
            <p className="text-base font-semibold text-foreground">
              Đang đồng bộ thanh toán từ ngân hàng
            </p>
          </div>
        ) : (
          <div
            className={
              "mx-auto rounded-3xl border-2 border-border/80 bg-white " +
              "p-5 sm:p-6 shadow-sm flex items-center justify-center"
            }
          >
            {qrImageUrl ? (
              <img
                src={qrImageUrl}
                alt="Mã VietQR thanh toán"
                className="size-70 object-contain"
              />
            ) : qrValue.length > 0 ? (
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
        )}

        {amountText ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <strong className="text-2xl sm:text-3xl font-extrabold tabular-nums">
              {amountText}
            </strong>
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