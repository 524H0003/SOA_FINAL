import { CheckCircle2, Send, Star, UtensilsCrossed } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  selectedTags,
  onToggleTag,
  onSubmitReview,
  isSubmittingReview = false,
  reviewSubmitted = false,
}: {
  /** Selected star count (1-5 or 0 for unselected). */
  readonly rating: number;
  /** Rating change handler. */
  readonly onRatingChange: (stars: number) => void;
  /** Current feedback comment text. */
  readonly feedback: string;
  /** Comment change handler. */
  readonly onFeedbackChange: (text: string) => void;
  /** Optional/required customer name for support follow-up. */
  readonly customerName: string;
  /** Customer name change handler. */
  readonly onCustomerNameChange: (name: string) => void;
  /** Optional/required customer phone for support follow-up. */
  readonly customerPhone: string;
  /** Customer phone change handler. */
  readonly onCustomerPhoneChange: (phone: string) => void;
  /** List of selected compliment tags. */
  readonly selectedTags: readonly string[];
  /** Compliment tag click toggle handler. */
  readonly onToggleTag: (tag: string) => void;
  /** Optional standalone submit callback (enables review in cash flow). */
  readonly onSubmitReview?: () => void;
  /** True while review submission is in flight. */
  readonly isSubmittingReview?: boolean;
  /** True once customer review has been submitted for this session. */
  readonly reviewSubmitted?: boolean;
}): React.JSX.Element {
  const isContactRequired = rating > 0 && rating <= 3;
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
            className="min-h-[90px] resize-none text-xs sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="customer-review-name"
              className="text-muted-foreground text-xs font-semibold"
            >
              Tên khách hàng{" "}
              {isContactRequired ? "(Bắt buộc để hỗ trợ)" : "(Tùy chọn)"}
            </label>
            <Input
              id="customer-review-name"
              placeholder="Nhập tên của bạn..."
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              className="h-9 text-xs sm:text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="customer-review-phone"
              className="text-muted-foreground text-xs font-semibold"
            >
              Số điện thoại{" "}
              {isContactRequired ? "(Bắt buộc để hỗ trợ)" : "(Tùy chọn)"}
            </label>
            <Input
              id="customer-review-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Nhập số điện thoại"
              value={customerPhone}
              onChange={(e) =>
                onCustomerPhoneChange(
                  e.target.value.replace(/\D/g, "").slice(0, 10),
                )
              }
              className="h-9 text-xs sm:text-sm"
            />
          </div>
        </div>
      </div>

      {onSubmitReview ? (
        <div className="pt-2">
          {reviewSubmitted ? (
            <div
              className={
                "flex items-center justify-center gap-2 rounded-xl " +
                "bg-emerald-500/10 py-2.5 text-sm font-semibold text-emerald-700"
              }
            >
              <CheckCircle2 className="size-4" />
              Cảm ơn bạn đã gửi đánh giá!
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              disabled={isSubmittingReview}
              onClick={onSubmitReview}
            >
              <Send className="size-4" />
              {isSubmittingReview ? "Đang gửi đánh giá..." : "Gửi đánh giá"}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Predefined tip selection options and interactive pill grid. */
