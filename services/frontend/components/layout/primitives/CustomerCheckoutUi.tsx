import { CheckCircle2, QrCode, Star, UtensilsCrossed } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Textarea } from "@/components/ui/textarea";

/**
 * Unified single-frame card with floating vertical divider for checkout &
 * rating.
 */
export function UnifiedCheckoutExperienceCard({
  paymentSection,
  ratingSection,
}: {
  /** Left column: mandatory payment, tip, and VietQR. */
  readonly paymentSection: React.ReactNode;
  /** Right column: optional 1-5 star dining rating and comments. */
  readonly ratingSection: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-card w-full rounded-3xl border " +
        "relative p-6 shadow-sm sm:p-8 lg:p-10"
      }
    >
      <div
        className={
          "grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14 " + "items-stretch"
        }
      >
        <div className="flex h-full w-full flex-col">{paymentSection}</div>

        {/* Floating vertical divider: stops 32px before top/bottom edges */}
        <div
          className={
            "absolute top-8 bottom-8 left-1/2 hidden w-px lg:block " +
            "bg-border/70 pointer-events-none -translate-x-1/2"
          }
        />

        <div className="flex h-full w-full flex-col">{ratingSection}</div>
      </div>
    </div>
  );
}

/** Interactive 1-5 star restaurant rating & feedback section. */
export function RestaurantRatingSection({
  rating,
  onRatingChange,
  feedback,
  onFeedbackChange,
  selectedTags,
  onToggleTag,
}: {
  /** Selected star count (1-5 or 0 for unselected). */
  readonly rating: number;
  /** Rating change handler. */
  readonly onRatingChange: (stars: number) => void;
  /** Current feedback comment text. */
  readonly feedback: string;
  /** Comment change handler. */
  readonly onFeedbackChange: (text: string) => void;
  /** List of selected compliment tags. */
  readonly selectedTags: readonly string[];
  /** Compliment tag click toggle handler. */
  readonly onToggleTag: (tag: string) => void;
}): React.JSX.Element {
  const availableTags = [
    "Nước lẩu chuẩn vị",
    "Chất lượng món ăn",
    "Phục vụ chu đáo",
    "Nước chấm đa dạng",
    "Không gian sạch sẽ",
    "Lên món nhanh",
  ];

  /** Maps star score to localized sentiment description. */
  function getRatingLabel(stars: number): string {
    switch (stars) {
      case 1:
        return "Cần cải thiện nhiều 😞";
      case 2:
        return "Tạm được, cần hoàn thiện 😐";
      case 3:
        return "Khá ổn, vừa vị 🙂";
      case 4:
        return "Rất ngon miệng & chu đáo 😊";
      case 5:
        return "Tuyệt vời, cực kỳ hài lòng! 🌟";
      default:
        return "";
    }
  }

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-primary flex items-center gap-2">
            <UtensilsCrossed className="size-4" />
            <span className={"text-xs font-bold tracking-wider uppercase"}>
              Trải nghiệm ẩm thực
            </span>
          </div>
          <h3 className="text-foreground text-lg font-extrabold sm:text-xl">
            Đánh giá bữa tiệc lẩu hôm nay
          </h3>
          <p className="text-muted-foreground text-xs">
            Đánh giá của quý khách giúp đội ngũ bếp và phục vụ hoàn thiện chất
            lượng mỗi ngày.
          </p>
        </div>

        <div
          className={
            "flex flex-col items-center justify-center gap-2.5 py-4 " +
            "bg-muted/30 border-border/60 rounded-2xl border"
          }
        >
          <div className="flex items-center gap-2 sm:gap-2.5">
            {[1, 2, 3, 4, 5].map((star) => {
              const isFilled = star <= rating;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => onRatingChange(star)}
                  className={
                    "rounded-xl p-1 transition-all hover:scale-110 " +
                    "focus:outline-none active:scale-95"
                  }
                  title={`${star} sao`}
                >
                  <Star
                    className={`size-8 transition-colors sm:size-9 ${
                      isFilled
                        ? "fill-amber-400 text-amber-400 drop-shadow-sm"
                        : "text-muted-foreground/30 hover:text-amber-300"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span
            className={
              "text-xs font-semibold transition-all sm:text-sm " +
              (rating > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground")
            }
          >
            {rating > 0
              ? getRatingLabel(rating)
              : "Chạm vào sao để đánh giá (tùy chọn)"}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-muted-foreground text-xs font-semibold">
            Điểm quý khách ấn tượng nhất:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  className={
                    "rounded-full px-2.5 py-1 text-xs font-medium " +
                    "transition-all " +
                    (isSelected
                      ? "bg-primary text-primary-foreground font-semibold " +
                        "shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted " +
                        "border-border/60 border")
                  }
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="customer-feedback"
            className="text-muted-foreground text-xs font-semibold"
          >
            Góp ý hoặc lời nhắn gửi thêm (tùy chọn):
          </label>
          <Textarea
            id="customer-feedback"
            placeholder={
              "Chia sẻ cảm nhận về món ăn, nước " + "lẩu, phục vụ..."
            }
            value={feedback}
            onChange={(e) => onFeedbackChange(e.target.value)}
            className="min-h-[110px] resize-none text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="border-border/60 border-t pt-2">
        <p className="text-muted-foreground/80 text-[11px] leading-relaxed">
          * Đánh giá và bình luận hoàn toàn tùy chọn. Quý khách có thể gửi đánh
          giá bất kỳ lúc nào trước hoặc sau khi thanh toán.
        </p>
      </div>
    </div>
  );
}

/** Predefined tip selection options and interactive pill grid. */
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
    { label: "+10.000 Ä‘", value: 10000 },
    { label: "+20.000 Ä‘", value: 20000 },
    { label: "+50.000 Ä‘", value: 50000 },
    { label: "+100.000 Ä‘", value: 100000 },
    { label: "+200.000 Ä‘", value: 200000 },
    { label: "+500.000 Ä‘", value: 500000 },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-foreground text-xs font-semibold">
          Tip cảm ơn nhân viên phục vụ bàn:
        </span>
        {selectedTip > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-primary text-xs font-bold">
              +{selectedTip.toLocaleString("vi-VN")} Ä‘
            </span>
            <button
              type="button"
              onClick={() => onSelectTip(0)}
              className={
                "text-muted-foreground text-[11px] " +
                "hover:text-destructive underline"
              }
            >
              Bỏ tip
            </button>
          </div>
        ) : null}
      </div>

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
  subtotalText,
  discountText,
  voucherCode,
  tipText,
  totalAmountText,
  qrPayload,
  isPaid,
  paymentMethod,
  tipSelector,
  onMethodChange,
  onConfirmPayment,
  onRequestCash,
  onFinishSession,
  onBack,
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
  /** VietQR SePay encoded payload. */
  readonly qrPayload: string;
  /** Payment completed flag. */
  readonly isPaid: boolean;
  /** Current payment method selection. */
  readonly paymentMethod: "QR" | "CASH";
  /** Embedded tip selection component. */
  readonly tipSelector?: React.ReactNode;
  /** Method selection handler. */
  readonly onMethodChange: (method: "QR" | "CASH") => void;
  /** QR payment confirmed by customer. */
  readonly onConfirmPayment: () => void;
  /** Cash payment requested at table. */
  readonly onRequestCash: () => void;
  /** Complete dining session and free table. */
  readonly onFinishSession: () => void;
  /** Back to active orders list (disabled when paid). */
  readonly onBack: () => void;
}): React.JSX.Element {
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

          <span
            className={
              "rounded-full px-3 py-1 text-xs font-bold shadow-xs " +
              (isPaid
                ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                : "border border-sky-300 bg-sky-50 text-sky-950")
            }
          >
            {isPaid ? "Đã thanh toán" : "Chờ thanh toán"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5 text-xs sm:text-sm">
          <div className="text-muted-foreground flex items-center justify-between">
            <span>Tạm tính món ăn</span>
            <span>{subtotalText}</span>
          </div>
          {discountText && voucherCode ? (
            <div className="text-primary flex items-center justify-between font-medium">
              <span>Ưu đãi voucher ({voucherCode})</span>
              <span>-{discountText}</span>
            </div>
          ) : null}
          {tipText ? (
            <div
              className={
                "flex items-center justify-between text-amber-600 " +
                "font-medium dark:text-amber-400"
              }
            >
              <span>Tiền tip nhân viên phục vụ</span>
              <span>+{tipText}</span>
            </div>
          ) : null}

          <div
            className={
              "border-border/60 flex items-center justify-between border-t pt-2"
            }
          >
            <span className="text-foreground text-sm font-bold sm:text-base">
              Tổng thanh toán
            </span>
            <span className="text-primary text-xl font-extrabold sm:text-2xl">
              {totalAmountText}
            </span>
          </div>
        </div>

        {!isPaid ? (
          <div className="flex flex-col gap-4">
            {tipSelector}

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
              <div className="flex flex-col items-center gap-2.5 text-center">
                <div
                  className={
                    "size-44 rounded-2xl border-2 sm:size-48 " +
                    "border-border/80 flex flex-col bg-white p-3 shadow-sm " +
                    "items-center justify-center gap-1.5"
                  }
                >
                  {qrPayload ? (
                    <img
                      src={qrPayload}
                      alt={`Mã QR thanh toán bàn ${tableNumber}`}
                      className="size-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-center">
                      <QrCode className="text-muted-foreground size-12" />
                      <span className="text-muted-foreground text-xs">
                        Tạo yêu cầu thanh toán để tải mã QR
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-muted-foreground max-w-xs text-xs">
                  {qrPayload
                    ? "Quét mã bằng ứng dụng ngân hàng. " +
                      "Trạng thái sẽ cập nhật sau khi hệ thống xác nhận giao dịch."
                    : "Mã QR thanh toán sẽ hiển thị sau khi tạo yêu cầu thanh toán."}
                </p>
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
          </div>
        ) : null}
      </div>

      <div className="border-border/60 flex flex-col gap-2 border-t pt-2">
        {!isPaid ? (
          <>
            {paymentMethod === "QR" ? (
              <Button size="lg" onClick={onConfirmPayment}>
                <CheckCircle2 />
                {qrPayload
                  ? "Cập nhật trạng thái thanh toán"
                  : "Tạo mã QR thanh toán"}
              </Button>
            ) : (
              <Button size="lg" onClick={onRequestCash}>
                Gọi nhân viên thu tiền mặt
              </Button>
            )}

            <Button variant="ghost" size="sm" onClick={onBack}>
              Quay lại xem đơn món
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Circular green checkmark badge in place */}
            <div
              className={
                "flex flex-col items-center justify-center gap-3 px-4 py-6 " +
                "rounded-3xl border-2 border-emerald-500/25 bg-emerald-500/10 " +
                "text-center"
              }
            >
              <div
                className={
                  "size-16 rounded-full bg-emerald-600/15 sm:size-20 " +
                  "flex items-center border-2 border-emerald-600/30 " +
                  "justify-center text-emerald-600 dark:text-emerald-400"
                }
              >
                <CheckCircle2 className="size-10 animate-pulse sm:size-12" />
              </div>
              <div className="flex flex-col gap-1">
                <span
                  className={
                    "text-base font-extrabold text-emerald-700 sm:text-lg " +
                    "dark:text-emerald-300"
                  }
                >
                  Thanh toán thành công!
                </span>
                <span className="text-muted-foreground max-w-xs text-xs">
                  Đã ghi nhận thanh toán {totalAmountText} cho Bàn {tableNumber}
                  . Chúc quý khách một ngày tuyệt vời!
                </span>
              </div>
            </div>

            <Button size="lg" onClick={onFinishSession}>
              Hoàn tất bữa ăn
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
