import {
  CheckCircle2,
  QrCode,
  Star,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";






import { Textarea } from "@/components/ui/textarea";



/** Unified single-frame card with floating vertical divider for checkout & rating. */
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
        "w-full rounded-3xl border border-border/80 bg-card " +
        "p-6 sm:p-8 lg:p-10 shadow-sm relative"
      }
    >
      <div
        className={
          "grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 " +
          "items-stretch"
        }
      >
        <div className="flex flex-col w-full h-full">
          {paymentSection}
        </div>

        {/* Floating vertical divider: stops 32px before top/bottom edges */}
        <div
          className={
            "hidden lg:block absolute left-1/2 top-8 bottom-8 w-px " +
            "bg-border/70 -translate-x-1/2 pointer-events-none"
          }
        />

        <div className="flex flex-col w-full h-full">
          {ratingSection}
        </div>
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
    "Bò Wagyu tươi mềm",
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
    <div className="flex flex-col justify-between h-full gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-primary">
            <UtensilsCrossed className="size-4" />
            <span
              className={
                "text-xs font-bold uppercase tracking-wider"
              }
            >
              Trải nghiệm ẩm thực
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-foreground">
            Đánh giá bữa tiệc lẩu hôm nay
          </h3>
          <p className="text-xs text-muted-foreground">
            Đánh giá của quý khách giúp đội ngũ bếp và phục
            vụ hoàn thiện
            chất lượng mỗi ngày.
          </p>
        </div>

        <div
          className={
            "flex flex-col items-center justify-center gap-2.5 py-4 " +
            "rounded-2xl bg-muted/30 border border-border/60"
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
                    "p-1 rounded-xl transition-all hover:scale-110 " +
                    "active:scale-95 focus:outline-none"
                  }
                  title={`${star} sao`}
                >
                  <Star
                    className={
                      `size-8 sm:size-9 transition-colors ${
                        isFilled
                          ? "text-amber-400 fill-amber-400 drop-shadow-sm"
                          : "text-muted-foreground/30 hover:text-amber-300"
                      }`
                    }
                  />
                </button>
              );
            })}
          </div>
          <span
            className={
              "text-xs sm:text-sm font-semibold transition-all " +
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
          <span className="text-xs font-semibold text-muted-foreground">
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
                    "px-2.5 py-1 rounded-full text-xs font-medium " +
                    "transition-all " +
                    (isSelected
                      ? "bg-primary text-primary-foreground font-semibold " +
                        "shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted " +
                        "border border-border/60")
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
            className="text-xs font-semibold text-muted-foreground"
          >
            Góp ý hoặc lời nhắn gửi thêm (tùy chọn):
          </label>
          <Textarea
            id="customer-feedback"
            placeholder={
              "Chia sẻ cảm nhận về món ăn, nước " +
              "lẩu, phục vụ..."
            }
            value={feedback}
            onChange={(e) => onFeedbackChange(e.target.value)}
            className="min-h-[110px] text-xs sm:text-sm resize-none"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-border/60">
        <p className="text-[11px] text-muted-foreground/80 leading-relaxed">
          * Đánh giá và bình luận hoàn toàn tùy chọn. Quý
          khách có thể gửi
          đánh giá bất kỳ lúc nào trước hoặc sau khi thanh toán.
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
        <span className="text-xs font-semibold text-foreground">
          Tip cảm ơn nhân viên phục vụ bàn:
        </span>
        {selectedTip > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary">
              +{selectedTip.toLocaleString("vi-VN")} Ä‘
            </span>
            <button
              type="button"
              onClick={() => onSelectTip(0)}
              className={
                "text-[11px] text-muted-foreground " +
                "hover:text-destructive underline"
              }
            >
              Bỏ tip
            </button>
          </div>
        ) : null}
      </div>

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

        <span
          className={
            "px-3 py-1 rounded-full text-xs font-bold shadow-xs " +
            (isPaid
              ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
              : "bg-sky-50 text-sky-950 border border-sky-300")
          }
        >
          {isPaid ? "Đã thanh toán" : "Chờ thanh toán"}
        </span>
      </div>

      <div className="flex flex-col gap-1.5 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Tạm tính món ăn</span>
          <span>{subtotalText}</span>
        </div>
        {discountText && voucherCode ? (
          <div className="flex items-center justify-between text-primary font-medium">
            <span>Ưu đãi voucher ({voucherCode})</span>
            <span>-{discountText}</span>
          </div>
        ) : null}
        {tipText ? (
          <div
            className={
              "flex items-center justify-between text-amber-600 " +
              "dark:text-amber-400 font-medium"
            }
          >
            <span>Tiền tip nhân viên phục vụ</span>
            <span>+{tipText}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-between pt-2 border-t border-border/60">
          <span className="text-sm sm:text-base font-bold text-foreground">
            Tổng thanh toán
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-primary">
            {totalAmountText}
          </span>
        </div>
      </div>

      {!isPaid ? (
        <div className="flex flex-col gap-4">
          {tipSelector}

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
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div
                className={
                  "size-44 sm:size-48 rounded-2xl border-2 " +
                  "border-border/80 bg-white p-3 shadow-sm flex flex-col " +
                  "items-center justify-center gap-1.5"
                }
              >
                <QrCode className="size-28 sm:size-32 text-neutral-900" />
                <span
                  className={
                    "text-[9px] font-bold text-neutral-500 " +
                    "tracking-wider font-mono"
                  }
                >
                  VIETQR · SEPAY
                </span>
              </div>
              <p className="text-xs text-muted-foreground max-w-xs">
                Mã QR đã tự động tích hợp số tiền và nội dung
                chuyển khoản.
                Quý khách quét bằng bất kỳ ứng dụng ngân hàng nào.
              </p>
              <code
                className={
                  "text-[10px] text-muted-foreground/70 font-mono " +
                  "bg-muted/50 px-2 py-0.5 rounded break-all max-w-sm"
                }
              >
                {qrPayload}
              </code>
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
                Nhân viên phục vụ hoặc thu ngân sẽ mang phiếu hóa
                đơn đến tận bàn
                để thu tiền và gửi tiền thừa cho quý khách.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>

    <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
      {!isPaid ? (
        <>
          {paymentMethod === "QR" ? (
            <Button size="lg" onClick={onConfirmPayment}>
              <CheckCircle2 />
              Xác nhận đã chuyển khoản thành công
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
              "flex flex-col items-center justify-center gap-3 py-6 px-4 " +
              "rounded-3xl bg-emerald-500/10 border-2 border-emerald-500/25 " +
              "text-center"
            }
          >
            <div
              className={
                "size-16 sm:size-20 rounded-full bg-emerald-600/15 " +
                "border-2 border-emerald-600/30 flex items-center " +
                "justify-center text-emerald-600 dark:text-emerald-400"
              }
            >
              <CheckCircle2 className="size-10 sm:size-12 animate-pulse" />
            </div>
            <div className="flex flex-col gap-1">
              <span
                className={
                  "text-base sm:text-lg font-extrabold text-emerald-700 " +
                  "dark:text-emerald-300"
                }
              >
                Thanh toán thành công!
              </span>
              <span className="text-xs text-muted-foreground max-w-xs">
                Đã ghi nhận thanh toán {totalAmountText} cho Bàn {tableNumber}.
                Chúc quý khách một ngày tuyệt vời!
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
