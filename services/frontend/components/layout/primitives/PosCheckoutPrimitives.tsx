import {
  Banknote,
  Loader2,
  Printer,
  QrCode,
  Receipt,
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
import type { ConsolidatedBillItem } from "./CustomerCartUi";

/** 1-tap Vietnamese cash denomination quick buttons for peak dining hours. */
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
    <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
      {presets.map((p) => {
        const isMatched = currentValue === String(p.amount);
        return (
          <button
            key={p.label}
            type="button"
            onClick={() => onSelectAmount(p.amount)}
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

/** Consolidated itemized dish list displayed on the POS bill panel. */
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
        Chi tiết món bàn đã gọi ({items.length} loại)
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

/** Spacious, print-ready consolidated receipt modal. */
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
      <DialogContent className="gap-5 p-6 sm:max-w-lg sm:p-7">
        <DialogHeader className="space-y-1.5 pr-8">
          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <Receipt className="size-3.5" />
            <span>{branchName}</span>
          </div>
          <DialogTitle className="text-lg font-extrabold sm:text-xl">
            Biên nhận thanh toán · {receiptId}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed sm:text-sm">
            Bàn {tableNumber} · {paidAtLabel} · {paymentMethodLabel} (
            {roundCount} đợt gọi món)
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={`${item.name}::${item.modifierName}::${item.unitPrice}`}
              className="flex items-start justify-between gap-4 py-1 text-sm"
            >
              <div className="flex min-w-0 flex-col">
                <span className="text-foreground font-medium">
                  {item.quantity}x {item.name}
                </span>
                <span className="text-muted-foreground text-xs">
                  {item.modifierName}
                </span>
              </div>
              <span className="font-semibold whitespace-nowrap tabular-nums">
                {formatVnd(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        <div
          className={
            "border-border/70 bg-muted/40 rounded-2xl border p-4 " +
            "flex flex-col gap-2 text-sm"
          }
        >
          <div className="text-muted-foreground flex items-center justify-between">
            <span>Tạm tính ({items.length} loại món)</span>
            <span className="text-foreground font-medium tabular-nums">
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
              <span className="font-semibold tabular-nums">-{discountVnd}</span>
            </div>
          ) : null}
          <Separator />
          <div className="flex items-center justify-between pt-0.5">
            <strong className="text-foreground text-base font-bold">
              Tổng thanh toán
            </strong>
            <strong className="text-lg font-extrabold tabular-nums sm:text-xl">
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

/** Customer-ready QR display dialog rendering a scannable 280x280px SVG QR. */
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
      <DialogContent className="gap-5 p-6 sm:max-w-xl sm:p-8">
        <DialogHeader className="items-center space-y-1.5 pr-6 text-center">
          <span className="text-muted-foreground text-xs font-medium sm:text-sm">
            {branchName}
          </span>
          <DialogTitle className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Bàn {tableNumber}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground pt-0.5 text-sm">
            {guideText}
          </DialogDescription>
        </DialogHeader>

        <div
          className={
            "border-border/80 mx-auto rounded-3xl border-2 bg-white " +
            "flex items-center justify-center p-5 shadow-sm sm:p-6"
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
            <div className="text-muted-foreground flex size-70 items-center justify-center">
              <QrCode className="size-16" />
            </div>
          )}
        </div>

        {amountText || waitingText ? (
          <div className="flex flex-col items-center gap-2 text-center">
            {amountText ? (
              <strong className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                {amountText}
              </strong>
            ) : null}
            {waitingText ? (
              <div
                className={
                  "inline-flex items-center gap-2 rounded-full border " +
                  "border-border/80 bg-muted/50 px-3.5 py-1.5 text-xs " +
                  "text-muted-foreground font-medium sm:text-sm"
                }
              >
                <Loader2 className="text-foreground size-4 animate-spin" />
                <span>{waitingText}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        <DialogFooter className="gap-2 pt-1 sm:justify-center sm:gap-3">
          {actions}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 2-tab payment method switcher separating cash drawer from QR checkout. */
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
    <div className="bg-muted/70 grid grid-cols-2 gap-1.5 rounded-xl p-1">
      <button
        type="button"
        onClick={() => onChange("CASH")}
        className={
          "flex h-10 items-center rounded-lg text-xs font-bold sm:text-sm " +
          "cursor-pointer justify-center gap-2 transition-all " +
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
          "flex h-10 items-center rounded-lg text-xs font-bold sm:text-sm " +
          "cursor-pointer justify-center gap-2 transition-all " +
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
    <div className="grid w-full grid-cols-2 gap-2.5 [&>button]:w-full">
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
    <div className="flex w-full flex-col gap-2 [&>button]:w-full">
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

/** Compact 1-tap quick-pick chip bar letting POS staff apply active vouchers. */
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
      <span className="text-muted-foreground text-xs font-medium">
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
