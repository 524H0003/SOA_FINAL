import { CheckCircle2, RefreshCw } from "lucide-react";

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
      <span className="text-foreground text-xs font-semibold">
        Tip cảm ơn nhân viên phục vụ bàn:
      </span>

      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {tipOptions.map((opt) => {
          const isSelected = selectedTip === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSelectTip(isSelected ? 0 : opt.value)}
              className={
                "rounded-xl px-1 py-2 text-xs font-semibold sm:px-1.5 " +
                "border text-center whitespace-nowrap transition-all " +
                (isSelected
                  ? "border-primary bg-primary/10 text-primary font-bold " +
                    "ring-primary/30 shadow-xs ring-1"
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
        "border-border/60 flex items-center justify-between border-t pt-3"
      }
    >
      <span className="text-foreground text-sm font-bold sm:text-base">
        Tổng thanh toán
      </span>
      <span className="text-primary text-xl font-extrabold sm:text-2xl">
        {totalAmountText}
      </span>
    </div>
  );

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="flex flex-col gap-4">
        <div className="border-border/60 flex items-center justify-between border-b pb-3">
          <div className="flex flex-col">
            <span
              className={
                "text-muted-foreground text-xs font-semibold " +
                "tracking-wider uppercase"
              }
            >
              Hóa đơn thanh toán
            </span>
            <h3 className="text-foreground text-lg font-extrabold sm:text-xl">
              Bàn {tableNumber}
            </h3>
          </div>
        </div>

        {!isPaid ? (
          <div className="flex flex-col gap-4">
            <div
              className={
                "bg-muted/50 flex items-center gap-1.5 rounded-2xl p-1 " +
                "border-border/60 border"
              }
            >
              <button
                type="button"
                onClick={() => onMethodChange("QR")}
                className={
                  "flex-1 rounded-xl py-1.5 text-xs font-bold transition-all " +
                  (paymentMethod === "QR"
                    ? "bg-card text-foreground border-border/70 border shadow-xs"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Chuyển khoản VietQR
              </button>
              <button
                type="button"
                onClick={() => onMethodChange("CASH")}
                className={
                  "flex-1 rounded-xl py-1.5 text-xs font-bold transition-all " +
                  (paymentMethod === "CASH"
                    ? "bg-card text-foreground border-border/70 border shadow-xs"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                Tiền mặt tại bàn
              </button>
            </div>

            {paymentMethod === "QR" ? (
              <div
                className={
                  "flex min-h-[240px] flex-col items-center " +
                  "justify-center gap-2.5 text-center"
                }
              >
                {isConfirmingSePay ? (
                  <div
                    className={
                      "flex flex-col items-center justify-center gap-4 " +
                      "px-4 py-7 text-center"
                    }
                  >
                    <div
                      className={
                        "relative flex size-24 items-center " +
                        "justify-center"
                      }
                    >
                      <span
                        className={
                          "absolute inset-0 animate-ping " +
                          "rounded-full bg-emerald-500/15"
                        }
                      />
                      <span
                        className={
                          "absolute inset-2 animate-pulse " +
                          "rounded-full bg-emerald-500/20"
                        }
                      />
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
                      <span className="text-foreground text-base font-bold tracking-tight">
                        Đang xác nhận giao dịch
                      </span>
                      <span className="text-muted-foreground text-xs">
                        Đã nhận tín hiệu từ ngân hàng, đang cập nhật hóa đơn...
                      </span>
                    </div>
                  </div>
                ) : isLoadingQr ? (
                  <div
                    className={
                      "border-border/80 size-48 rounded-2xl border sm:size-52 " +
                      "bg-muted/30 flex items-center justify-center " +
                      "text-muted-foreground text-xs"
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
                        "border-border/80 size-48 rounded-2xl border sm:size-52 " +
                        "bg-white object-contain p-2 shadow-sm"
                      }
                    />
                    <p className="text-muted-foreground text-xs whitespace-nowrap">
                      Mở app ngân hàng quét mã để thanh toán
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-4">
                    <span className="text-destructive text-xs">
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
                  "bg-muted/30 border-border/60 rounded-2xl border p-4 " +
                  "flex flex-col gap-1.5 text-center"
                }
              >
                <span className="text-foreground text-xs font-bold sm:text-sm">
                  Thanh toán tiền mặt trực tiếp tại Bàn {tableNumber}
                </span>
                <p className="text-muted-foreground text-xs leading-relaxed">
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
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div
                className={
                  "flex size-20 items-center rounded-full bg-emerald-500/10 " +
                  "justify-center"
                }
              >
                <CheckCircle2 className="size-11 text-emerald-600" />
              </div>
              <h4
                className={
                  "text-xl font-extrabold tracking-tight sm:text-2xl " +
                  "text-foreground"
                }
              >
                Thanh toán thành công!
              </h4>
              <strong
                className={
                  "text-foreground text-3xl font-black tabular-nums sm:text-4xl"
                }
              >
                {totalAmountText}
              </strong>
              <p className="text-muted-foreground text-xs sm:text-sm">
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
