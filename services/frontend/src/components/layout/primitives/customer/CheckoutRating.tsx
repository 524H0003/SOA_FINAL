import {
  Star,
  UtensilsCrossed,
} from "lucide-react";







import { Input } from "@/components/ui/input";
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
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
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
            className="min-h-[90px] text-xs sm:text-sm resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="customer-review-name"
              className="text-xs font-semibold text-muted-foreground"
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
              className="text-xs font-semibold text-muted-foreground"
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
                onCustomerPhoneChange(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              className="h-9 text-xs sm:text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Predefined tip selection options and interactive pill grid. */