import {
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";









/** Preset tip amount selector used on the checkout slip. */
export function TipSelectorGroup({
  selectedTip,
  onSelectTip,
}: {
  /** Current selected tip in VND. */
  readonly selectedTip: number;
  /** Tip change handler. */
  readonly onSelectTip: (tipVnd: number) => void;
}): React.JSX.Element {
  const tipOptions = [
    { label: "10.000 đ", value: 10000 },
    { label: "20.000 đ", value: 20000 },
    { label: "50.000 đ", value: 50000 },
    { label: "100.000 đ", value: 100000 },
    { label: "200.000 đ", value: 200000 },
    { label: "500.000 đ", value: 500000 },
  ];

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-foreground">
        Tip cảm ơn nhân viên phục vụ bàn:
      </span>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {tipOptions.map((opt) => {
          const isSelected = selectedTip === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSelectTip(isSelected ? 0 : opt.value)}
              className={
                "py-2 px-1 sm:px-1.5 rounded-xl text-xs font-semibold " +
                "whitespace-nowrap transition-all text-center border " +
                (isSelected
                  ? "border-primary bg-primary/10 text-primary font-bold " +
                    "shadow-xs ring-1 ring-primary/30"
                  : "border-border/80 bg-card hover:bg-muted/50 " +
                    "text-foreground")
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Left column payment section with VietQR, tip, and in-place green checkmark. */
export function CheckoutPaymentSection({
  tableNumber,
  totalAmountText,
  qrImageUrl,
  isLoadingQr,
  isConfirmingSePay,
  isPaid,
  paymentMethod,
  tipSelector,
  onRetryQr,
  onMethodChange,
  onRequestCash,
  onFinishSession,
  onBack: _onBack,
}: {
  /** Table code. */
  readonly tableNumber: string;
  /** Active session id. */
  readonly sessionId: string;
  /** Food subtotal formatted string. */
  readonly subtotalText: string;
  /** Optional discount formatted string. */
  readonly discountText?: string;
  /** Optional voucher coupon code. */
  readonly voucherCode?: string | null;
  /** Optional tip formatted string. */
  readonly tipText?: string;
  /** Total final amount formatted string. */
  readonly totalAmountText: string;
  /** Live VietQR image URL from payment-service. */
  readonly qrImageUrl?: string | null;
  /** Loading flag while generating VietQR. */
  readonly isLoadingQr?: boolean;
  /** Brief confirming transition after SePay detects transfer. */
  readonly isConfirmingSePay?: boolean;
  /** Payment completed flag. */
  readonly isPaid: boolean;
  /** Current payment method selection. */
  readonly paymentMethod: "QR" | "CASH";
  /** Embedded tip selection component. */
  readonly tipSelector?: React.ReactNode;
  /** Retry generating VietQR image URL. */
  readonly onRetryQr?: () => void;
  /** Method selection handler. */
  readonly onMethodChange: (method: "QR" | "CASH") => void;
  /** Cash payment requested at table. */
  readonly onRequestCash: () => void;
  /** Complete dining session and free table. */
  readonly onFinishSession: () => void;
  /** Back to active orders list (disabled when paid). */
  readonly onBack: () => void;
}): React.JSX.Element {
  const priceSummaryBlock = (
    <div
      className={
        "flex items-center justify-between pt-3 border-t border-border/60"
      }
    >
      <span className="text-sm sm:text-base font-bold text-foreground">
        Tổng thanh toán
      </span>
      <span className="text-xl sm:text-2xl font-extrabold text-primary">
        {totalAmountText}
      </span>
    </div>
  );

  return (
    <div className="flex flex-col justify-between h-full gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="flex flex-col">
            <span
              className={
                "text-xs font-semibold text-muted-foreground " +
                "uppercase tracking-wider"
              }
            >
              Hóa đơn thanh toán
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-foreground">
              Bàn {tableNumber}
            </h3>
          </div>
        </div>

        {!isPaid ? (
          <div className="flex flex-col gap-4">
            <div
              className={
                "flex items-center gap-1.5 p-1 rounded-2xl bg-muted/50 " +
                "border border-border/60"
              }
            >
              <button
                type="button"
                onClick={() => onMethodChange("QR")}
                className={
                  "flex-1 py-1.5 rounded-xl text-xs font-bold transition-all " +
                  (paymentMethod === "QR"
                    ? "bg-card text-foreground shadow-xs border border-border/70"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Chuyển khoản VietQR
              </button>
              <button
                type="button"
                onClick={() => onMethodChange("CASH")}
                className={
                  "flex-1 py-1.5 rounded-xl text-xs font-bold transition-all " +
                  (paymentMethod === "CASH"
                    ? "bg-card text-foreground shadow-xs border border-border/70"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Tiền mặt tại bàn
              </button>
            </div>

            {paymentMethod === "QR" ? (
              <div className="flex flex-col items-center justify-center min-h-[240px] gap-2.5 text-center">
                {isConfirmingSePay ? (
                  <div
                    className={
                      "flex flex-col items-center justify-center gap-4 " +
                      "py-7 px-4 text-center"
                    }
                  >
                    <div className="relative flex items-center justify-center size-24">
                      <span className="absolute inset-0 rounded-full bg-emerald-500/15 animate-ping" />
                      <span className="absolute inset-2 rounded-full bg-emerald-500/20 animate-pulse" />
                      <div
                        className={
                          "relative size-16 rounded-full bg-emerald-500 " +
                          "text-white shadow-lg shadow-emerald-500/30 " +
                          "flex items-center justify-center"
                        }
                      >
                        <CheckCircle2 className="size-8 stroke-[2.2]" />
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-base font-bold tracking-tight text-foreground">
                        Đang xác nhận giao dịch
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Đã nhận tín hiệu từ ngân hàng, đang cập nhật hóa đơn...
                      </span>
                    </div>
                  </div>
                ) : isLoadingQr ? (
                  <div
                    className={
                      "size-48 sm:size-52 rounded-2xl border border-border/80 " +
                      "bg-muted/30 flex items-center justify-center " +
                      "text-xs text-muted-foreground"
                    }
                  >
                    Đang tạo mã VietQR...
                  </div>
                ) : qrImageUrl ? (
                  <>
                    <img
                      src={qrImageUrl}
                      alt="Mã VietQR thanh toán"
                      className={
                        "size-48 sm:size-52 rounded-2xl border border-border/80 " +
                        "bg-white p-2 shadow-sm object-contain"
                      }
                    />
                    <p className="text-xs text-muted-foreground whitespace-nowrap">
                      Mở app ngân hàng quét mã để thanh toán
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-4">
                    <span className="text-xs text-destructive">
                      Không tạo được mã VietQR.
                    </span>
                    {onRetryQr ? (
                      <Button variant="outline" size="sm" onClick={onRetryQr}>
                        <RefreshCw />
                        Thử tạo lại mã
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
            ) : (
              <div
                className={
                  "p-4 rounded-2xl bg-muted/30 border border-border/60 " +
                  "text-center flex flex-col gap-1.5"
                }
              >
                <span className="text-xs sm:text-sm font-bold text-foreground">
                  Thanh toán tiền mặt trực tiếp tại Bàn {tableNumber}
                </span>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Nhân viên phục vụ hoặc thu ngân sẽ mang phiếu hóa đơn đến tận
                  bàn để thu tiền và gửi tiền thừa cho quý khách.
                </p>
              </div>
            )}

            {tipSelector}

            {priceSummaryBlock}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 pt-2">
        {!isPaid ? (
          paymentMethod === "CASH" ? (
            <Button size="lg" onClick={onRequestCash}>
              Gọi nhân viên thu tiền mặt
            </Button>
          ) : null
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col items-center text-center gap-3 py-4">
              <div
                className={
                  "size-20 rounded-full bg-emerald-500/10 flex items-center " +
                  "justify-center"
                }
              >
                <CheckCircle2 className="size-11 text-emerald-600" />
              </div>
              <h4
                className={
                  "text-xl sm:text-2xl font-extrabold tracking-tight " +
                  "text-foreground"
                }
              >
                Thanh toán thành công!
              </h4>
              <strong
                className={
                  "text-3xl sm:text-4xl font-black tabular-nums text-foreground"
                }
              >
                {totalAmountText}
              </strong>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Bàn {tableNumber} · Cảm ơn quý khách đã dùng bữa!
              </p>
            </div>

            <Button size="lg" onClick={onFinishSession}>
              Hoàn tất &amp; Rời bàn
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}