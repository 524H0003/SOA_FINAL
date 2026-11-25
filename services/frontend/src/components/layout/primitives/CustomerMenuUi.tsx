import {
  ArrowRight,
  Beef,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Copy,
  Eye,
  Fish,
  Flame,
  Image,
  Leaf,
  Minus,
  Plus,
  QrCode,
  Search,
  Soup,
  Ticket,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";


import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import type {
  OrderStatus,
} from "@/src/types/restaurant";

/**
 * Modern responsive category navigation & submit-to-search toolbar preventing
 * redundant keystroke filtering and ensuring full category visibility.
 */
export function MenuFilterBar({
  categories,
  activeCategory,
  onSelectCategory,
  keyword,
  onKeywordChange,
  stacked = false,
}: {
  /** List of dish categories. */
  readonly categories: readonly string[];
  /** Currently selected category tab. */
  readonly activeCategory: string;
  /** Category select handler. */
  readonly onSelectCategory: (category: string) => void;
  /** Applied search keyword string. */
  readonly keyword: string;
  /** Submitted search keyword handler. */
  readonly onKeywordChange: (text: string) => void;
  /** Places search on its own full-width row above wrapped categories. */
  readonly stacked?: boolean;
}): React.JSX.Element {
  const [draft, setDraft] = useState<string>(keyword);

  useEffect(() => {
    setDraft(keyword);
  }, [keyword]);

  /** Triggers search query strictly on form submit / Enter key press. */
  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    onKeywordChange(draft.trim());
  }

  /** Resets both draft text and active search keyword filter. */
  function handleClearSearch(): void {
    setDraft("");
    onKeywordChange("");
  }

  const searchFormEl = (
    <form
      onSubmit={handleSearchSubmit}
      className={
        "flex items-center gap-2 shrink-0 " +
        (stacked ? "w-full" : "w-full lg:w-[27rem]")
      }
    >
      <div className="flex-1 min-w-0">
        <InputGroup className={stacked ? "h-11 rounded-2xl" : "h-11 sm:h-12 rounded-2xl"}>
          <InputGroupAddon>
            <Search className="size-5 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Tìm nước lẩu, thịt nhúng..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="text-sm sm:text-base font-medium"
          />
          {draft.length > 0 || keyword.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Xóa tìm kiếm"
                onClick={handleClearSearch}
              >
                <X className="size-4" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>
      <Button
        type="submit"
        className={
          (stacked ? "h-11 px-4" : "h-11 sm:h-12 px-5") +
          " rounded-2xl font-bold shrink-0"
        }
      >
        Tìm kiếm
      </Button>
    </form>
  );

  const categoryListEl = (
    <div
      className={
        stacked
          ? "flex flex-wrap items-center gap-2"
          : "flex flex-wrap items-center gap-2.5 flex-1"
      }
    >
      {categories.map((cat) => {
        const isSelected = activeCategory === cat;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={
              (stacked
                ? "h-10 px-4 rounded-xl text-sm"
                : "h-11 sm:h-12 px-5 rounded-2xl text-sm sm:text-base") +
              " font-bold whitespace-nowrap transition-all shadow-xs " +
              (isSelected
                ? "bg-primary text-primary-foreground shadow-sm ring-2 " +
                  "ring-primary/20"
                : "bg-muted/70 text-foreground/80 hover:bg-muted " +
                  "hover:text-foreground border border-border/80")
            }
          >
            {cat}
          </button>
        );
      })}
    </div>
  );

  if (stacked) {
    return (
      <div className="flex flex-col gap-3.5 pb-4 border-b border-border/60">
        {searchFormEl}
        {categoryListEl}
      </div>
    );
  }

  return (
    <div
      className={
        "flex flex-col lg:flex-row items-stretch lg:items-center " +
        "justify-between gap-4 py-3 border-b border-border/60 pb-5"
      }
    >
      {categoryListEl}
      {searchFormEl}
    </div>
  );
}

/** Visual category header banner inside dish cards for instant recognition. */
export function DishVisualBanner({
  category,
  isAvailable,
  imageUrl,
  badge,
}: {
  /** Hotpot dish category label. */
  readonly category: string;
  /** Availability status controlling visual contrast. */
  readonly isAvailable: boolean;
  /** Optional food photography image URL. */
  readonly imageUrl?: string;
  /** Optional merchandising promotional badge. */
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
}): React.JSX.Element {
  let badgeEl: React.JSX.Element | null = null;
  if (badge === "BEST_SELLER") {
    badgeEl = (
      <span
        className={
          "absolute top-2.5 right-2.5 rounded-full bg-amber-500/90 " +
          "text-amber-950 px-2.5 py-0.5 text-[11px] font-bold " +
          "tracking-wide uppercase shadow-xs backdrop-blur-xs"
        }
      >
        Bán chạy
      </span>
    );
  } else if (badge === "HOT") {
    badgeEl = (
      <span
        className={
          "absolute top-2.5 right-2.5 rounded-full bg-rose-500/90 " +
          "text-white px-2.5 py-0.5 text-[11px] font-bold " +
          "tracking-wide uppercase shadow-xs backdrop-blur-xs"
        }
      >
        Nổi bật
      </span>
    );
  } else if (badge === "NEW") {
    badgeEl = (
      <span
        className={
          "absolute top-2.5 right-2.5 rounded-full bg-emerald-500/90 " +
          "text-white px-2.5 py-0.5 text-[11px] font-bold " +
          "tracking-wide uppercase shadow-xs backdrop-blur-xs"
        }
      >
        Món mới
      </span>
    );
  }

  if (imageUrl) {
    const imgCls = isAvailable
      ? "h-40 sm:h-44 w-full object-cover transition-transform duration-300"
      : "h-40 sm:h-44 w-full object-cover grayscale opacity-40";

    return (
      <div
        className={
          "relative h-40 sm:h-44 w-full overflow-hidden rounded-2xl " +
          "border border-border/60 bg-muted/40"
        }
      >
        <img src={imageUrl} alt={category} className={imgCls} loading="lazy" />
        <div
          className={
            "absolute inset-0 bg-gradient-to-t from-black/50 " +
            "via-transparent to-transparent pointer-events-none"
          }
        />
        {badgeEl}
      </div>
    );
  }

  let icon = <Soup className="size-10" />;
  let gradientCls =
    "bg-gradient-to-br from-amber-500/15 via-orange-500/10 " +
    "to-transparent text-amber-700 dark:text-amber-400";

  if (category === "Nước lẩu") {
    icon = <Flame className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-red-500/15 via-orange-500/15 " +
      "to-transparent text-red-600 dark:text-red-400";
  } else if (category === "Thịt nhúng") {
    icon = <Beef className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-rose-500/15 via-red-500/15 " +
      "to-transparent text-rose-600 dark:text-rose-400";
  } else if (category === "Hải sản") {
    icon = <Fish className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-sky-500/15 via-cyan-500/15 " +
      "to-transparent text-sky-600 dark:text-sky-400";
  } else if (category === "Rau & Nấm") {
    icon = <Leaf className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-emerald-500/15 via-teal-500/15 " +
      "to-transparent text-emerald-600 dark:text-emerald-400";
  } else if (category === "Đồ ăn kèm") {
    icon = <UtensilsCrossed className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-amber-500/15 via-orange-500/15 " +
      "to-transparent text-amber-600 dark:text-amber-400";
  } else if (category === "Đồ uống" || category === "Mì & Đồ uống") {
    icon = <Coffee className="size-10" />;
    gradientCls =
      "bg-gradient-to-br from-teal-500/15 via-cyan-500/15 " +
      "to-transparent text-teal-600 dark:text-teal-400";
  }

  const baseCls =
    "relative flex h-40 sm:h-44 w-full items-center justify-center " +
    `rounded-2xl border border-border/60 ${gradientCls} transition-all duration-200`;
  const bannerCls = isAvailable ? baseCls : `${baseCls} opacity-40 grayscale`;
  return (
    <div className={bannerCls}>
      {icon}
      {badgeEl}
    </div>
  );
}

/** Single workflow step metadata rendered inside StepTracker. */
interface TrackerStep {
  /** 1-based step index. */
  readonly index: number;
  /** Concise Vietnamese stage title. */
  readonly label: string;
}

/** Four-step visual order tracker matching customer & kitchen lifecycle. */
export function StepTracker({
  status,
}: {
  /** Current order status in workflow. */
  readonly status: OrderStatus;
}): React.JSX.Element {
  if (status === "CANCELLED") {
    const cancelCls =
      "flex items-center gap-2 rounded-xl border bg-muted/40 " +
      "px-3 py-2 text-xs text-muted-foreground";
    return (
      <div className={cancelCls}>
        <X className="size-3.5" />
        <span>
          Đơn hàng này đã được hủy và hoàn nguyên liệu giữ chỗ.
        </span>
      </div>
    );
  }

  const stepIndex =
    status === "PENDING_KITCHEN"
      ? 1
      : status === "PREPARING"
        ? 2
        : status === "SERVED"
          ? 3
          : 4;

  const steps: readonly TrackerStep[] = [
    { index: 1, label: "Đã gửi bếp" },
    { index: 2, label: "Bếp đang làm" },
    { index: 3, label: "Đã xuất món" },
    { index: 4, label: "Hoàn tất" },
  ];

  const progressWidth =
    stepIndex === 1
      ? "0%"
      : stepIndex === 2
        ? "25%"
        : stepIndex === 3
          ? "50%"
          : "75%";

  return (
    <div className="w-full py-2 px-1 sm:px-2">
      <div className="relative grid grid-cols-4 items-start">
        {/* Continuous horizontal background line connecting centers of 4 nodes */}
        <div
          className={
            "absolute top-4 left-[12.5%] right-[12.5%] h-1 " +
            "-translate-y-1/2 bg-muted/80 rounded-full"
          }
        />

        {/* Dynamic active green fill progress line */}
        <div
          className={
            "absolute top-4 left-[12.5%] h-1 -translate-y-1/2 " +
            "bg-emerald-500 rounded-full transition-all duration-300"
          }
          style={{ width: progressWidth }}
        />

        {steps.map((step) => {
          const isPassedOrActive = stepIndex >= step.index;
          const isCurrent = stepIndex === step.index;

          return (
            <div
              key={step.index}
              className="relative z-10 flex flex-col items-center gap-1.5"
            >
              <div
                className={
                  "size-8 rounded-full flex items-center justify-center " +
                  "transition-all ring-4 ring-card " +
                  (isPassedOrActive
                    ? "bg-emerald-500 text-white shadow-xs font-bold"
                    : "bg-muted text-muted-foreground/60 border border-border/80")
                }
              >
                {isPassedOrActive ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : (
                  <span className="size-2 rounded-full bg-muted-foreground/40" />
                )}
              </div>

              <span
                className={
                  "text-[11px] sm:text-xs text-center transition-colors " +
                  "whitespace-nowrap " +
                  (isCurrent
                    ? "font-bold text-foreground"
                    : isPassedOrActive
                      ? "font-semibold text-emerald-700 dark:text-emerald-400"
                      : "text-muted-foreground/70")
                }
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Slide item format for hero banner carousel. */
export interface HeroSlideItem {
  /** Main slide headline. */
  readonly title: string;
  /** Subtitle narrative. */
  readonly subtitle: string;
  /** Accent pill badge text. */
  readonly badgeText: string;
  /** Full background photo URL. */
  readonly imageUrl: string;
}

/** Pre-curated hotpot promotional campaign slides. */
const DEFAULT_HOTPOT_SLIDES: readonly HeroSlideItem[] = [
  {
    title: "Đại tiệc Nhúng Lẩu Thượng Hạng",
    subtitle:
      "Thưởng thức 5 vị nước lẩu truyền thống, " +
      "thịt bò Wagyu mềm tan " +
      "và hải sản tươi sống mỗi ngày. Gọi món " +
      "tại bàn tức thì qua mã QR.",
    badgeText: "Ưu đãi độc quyền hôm nay",
    imageUrl:
      "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: "Khung Giờ Vàng · Tặng Set Rau Nấm Tươi",
    subtitle:
      "Thưởng thức set rau nhúng và nấm tươi không " +
      "giới hạn cho mọi bàn " +
      "đặt trước hoặc dùng bữa trong khung giờ 11h - 14h hàng ngày.",
    badgeText: "Sự kiện nổi bật trong tuần",
    imageUrl:
      "https://images.unsplash.com/photo-1569058242252-623df46b5025?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    title: "Đặc Quyền Hội Viên · Giảm Ngay 50.000 đ",
    subtitle:
      "Áp dụng trực tiếp mã ưu đãi GIAM50K cho hóa đơn từ 400.000 đ. " +
      "Tích lũy điểm thưởng và nhận quà sinh nhật đặc sắc tại bàn.",
    badgeText: "Chương trình tri ân thành viên",
    imageUrl:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
];

/** Visual hero promotional showcase with background photo & image switcher. */
export function HeroShowcase({
  title,
  subtitle,
  badgeText,
  imageUrl,
  actions,
  onChangeBackground,
}: {
  /** Main hero headline. */
  readonly title: string;
  /** Subtitle narrative. */
  readonly subtitle: string;
  /** Accent pill badge text. */
  readonly badgeText: string;
  /** Full background photo URL. */
  readonly imageUrl: string;
  /** Call to action buttons. */
  readonly actions?: React.ReactNode;
  /** Handler to open image background switcher. */
  readonly onChangeBackground?: () => void;
}): React.JSX.Element {
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const slides: readonly HeroSlideItem[] = useMemo(() => [
    { title, subtitle, badgeText, imageUrl },
    DEFAULT_HOTPOT_SLIDES[1]!,
    DEFAULT_HOTPOT_SLIDES[2]!,
  ], [title, subtitle, badgeText, imageUrl]);

  useEffect(() => {
    if (isPaused) {
      return;
    }
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const currentSlide = slides.at(slideIdx) ?? slides[0]!;

  const outerCls =
    "relative overflow-hidden rounded-3xl border border-border/70 " +
    "bg-neutral-950 text-white shadow-lg min-h-[360px] " +
    "sm:min-h-[420px] flex flex-col justify-end p-6 sm:p-10 select-none";
  const overlayCls =
    "absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 " +
    "to-black/25 z-10 pointer-events-none";
  const bgImgStyle = {
    backgroundImage: `url(${currentSlide.imageUrl})`,
    backgroundPosition: "center",
    backgroundSize: "cover",
  };
  const badgeCls =
    "inline-flex items-center gap-1.5 rounded-full " +
    "bg-orange-500/25 border border-orange-500/40 text-orange-200 " +
    "px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-md";
  const btnChangeCls =
    "flex items-center gap-1.5 rounded-full bg-black/60 " +
    "hover:bg-black/80 text-white/90 backdrop-blur-md px-3.5 py-1.5 " +
    "text-xs font-medium border border-white/20 transition-colors shadow-sm";

  const titleCls =
    "text-2xl sm:text-4xl md:text-5xl font-extrabold " +
    "tracking-tight text-white leading-tight";

  const arrowBtnCls =
    "size-9 sm:size-10 rounded-full bg-black/40 hover:bg-black/75 " +
    "text-white backdrop-blur-md flex items-center justify-center " +
    "transition-all border border-white/20 active:scale-95 cursor-pointer";

  return (
    <div
      className={outerCls}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="absolute inset-0 transition-all duration-700"
        style={bgImgStyle}
      />
      <div className={overlayCls} />

      {/* Slide Navigation Arrows */}
      <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() =>
            setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
          }
          className={arrowBtnCls}
          aria-label="Slide trước"
        >
          <ChevronLeft className="size-5" />
        </button>
      </div>

      <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
          className={arrowBtnCls}
          aria-label="Slide tiếp theo"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {onChangeBackground ? (
        <div className="absolute top-4 right-4 z-20">
          <button
            type="button"
            onClick={onChangeBackground}
            className={btnChangeCls}
          >
            <Image className="size-3.5" />
            <span>Đổi ảnh bìa lẩu</span>
          </button>
        </div>
      ) : null}

      <div className="relative z-20 max-w-2xl flex flex-col gap-3">
        <div className="inline-flex items-center gap-2">
          <span className={badgeCls}>
            {currentSlide.badgeText}
          </span>
        </div>
        <h1 className={titleCls}>{currentSlide.title}</h1>
        <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
          {currentSlide.subtitle}
        </p>
        {actions ? (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {actions}
          </div>
        ) : null}
      </div>

      {/* Slide Dots Indicator */}
      <div className="absolute bottom-5 right-6 z-20 flex items-center gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSlideIdx(idx)}
            aria-label={`Chuyển tới slide ${idx + 1}`}
            className={
              "h-2 rounded-full transition-all cursor-pointer " +
              (idx === slideIdx
                ? "w-7 bg-white"
                : "w-2 bg-white/40 hover:bg-white/70")
            }
          />
        ))}
      </div>
    </div>
  );
}

/** Props for hero promotional action buttons inside HeroShowcase. */
export interface HeroActionButtonProps {
  /** Label content and optional icon. */
  readonly children: React.ReactNode;
  /** Click action callback. */
  readonly onClick?: () => void;
  /** Visual style variant. */
  readonly variant?: "primary" | "glass";
}

/** High contrast action button designed specifically for HeroShowcase banners. */
export function HeroActionButton({
  children,
  onClick,
  variant = "primary",
}: HeroActionButtonProps): React.JSX.Element {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full " +
    "px-5 py-2.5 text-sm sm:text-base font-semibold transition-all " +
    "shadow-md active:scale-98 cursor-pointer select-none";
  const cls =
    variant === "primary"
      ? `${base} bg-white text-neutral-950 hover:bg-neutral-100`
      : `${base} bg-black/55 text-white border border-white/30 ` +
        "hover:bg-black/75 backdrop-blur-md";
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

/** Interactive promotional voucher card with 1-click copy code action. */
export function VoucherPromoCard({
  code,
  campaignName,
  discountText,
  minOrderText,
  onCopy,
}: {
  /** Voucher coupon code. */
  readonly code: string;
  /** Campaign title. */
  readonly campaignName: string;
  /** Formatted discount value (e.g. Giảm 20%). */
  readonly discountText: string;
  /** Minimum order note. */
  readonly minOrderText: string;
  /** Action handler to copy code with toast feedback. */
  readonly onCopy: () => void;
}): React.JSX.Element {
  const cardCls =
    "relative flex flex-col justify-between overflow-hidden " +
    "rounded-2xl border border-border/80 bg-gradient-to-br " +
    "from-card to-muted/30 p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow";
  const badgeCls =
    "inline-flex items-center gap-1.5 rounded-lg bg-orange-500/10 " +
    "text-orange-600 dark:text-orange-400 font-bold px-2.5 py-1 text-xs sm:text-sm";
  const copyBtnCls =
    "inline-flex items-center gap-1.5 rounded-xl border border-border/80 " +
    "bg-background hover:bg-muted px-3 py-1.5 text-xs sm:text-sm font-semibold " +
    "text-foreground transition-colors active:scale-95 shadow-xs";

  return (
    <div className={cardCls}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className={badgeCls}>
            <Ticket className="size-3.5 sm:size-4" />
            {discountText}
          </span>
          <span className="text-xs sm:text-sm text-muted-foreground font-medium">
            {minOrderText}
          </span>
        </div>
        <strong className="text-base sm:text-lg font-bold pt-1 text-foreground">
          {campaignName}
        </strong>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t mt-4">
        <code
          className={
            "rounded-lg bg-muted px-3 py-1.5 text-sm font-extrabold " +
            "tracking-wider text-foreground"
          }
        >
          {code}
        </code>
        <button type="button" onClick={onCopy} className={copyBtnCls}>
          <Copy className="size-3.5" />
          <span>Sao chép mã</span>
        </button>
      </div>
    </div>
  );
}

/** Spacious touch-friendly customization modal dialog content. */
export function SpaciousCustomDialogContent({
  children,
}: {
  /** Modal body elements. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <DialogContent
      className={
        "w-full sm:max-w-xl max-h-[92vh] overflow-y-auto " +
        "p-6 sm:p-8 rounded-3xl gap-6"
      }
    >
      {children}
    </DialogContent>
  );
}

/** Large touch-target radio choice card for dish modifiers. */
export function ModifierChoiceCard({
  name,
  priceDeltaText,
  isSelected,
  onClick,
}: {
  /** Modifier display name. */
  readonly name: string;
  /** Price delta label (+19.000 đ or Giá chuẩn). */
  readonly priceDeltaText: string;
  /** Active selection flag. */
  readonly isSelected: boolean;
  /** Selection callback handler. */
  readonly onClick: () => void;
}): React.JSX.Element {
  const cardCls = isSelected
    ? "flex items-center justify-between min-h-[56px] px-4 py-3 rounded-2xl " +
      "border-2 border-primary bg-primary/5 text-foreground shadow-xs " +
      "cursor-pointer transition-all"
    : "flex items-center justify-between min-h-[56px] px-4 py-3 rounded-2xl " +
      "border border-border/80 bg-card hover:bg-muted/40 text-muted-foreground " +
      "cursor-pointer transition-all";

  const radioCircleCls = isSelected
    ? "size-5 rounded-full border-2 border-primary flex items-center " +
      "justify-center bg-primary text-primary-foreground"
    : "size-5 rounded-full border-2 border-muted-foreground/40";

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
      className={cardCls}
    >
      <span className="text-sm sm:text-base font-semibold text-foreground">
        {name}
      </span>
      <div className="flex items-center gap-3 shrink-0">
        {priceDeltaText && priceDeltaText.length > 0 ? (
          <span
            className={
              "text-xs sm:text-sm font-bold text-foreground bg-muted/60 " +
              "px-2.5 py-1 rounded-lg border border-border/50"
            }
          >
            {priceDeltaText}
          </span>
        ) : null}
        <span className={radioCircleCls}>
          {isSelected ? <Check className="size-3.5 stroke-[3]" /> : null}
        </span>
      </div>
    </div>
  );
}

/** Large touch-friendly counter stepper with 48px touch targets. */
export function LargeTouchStepper({
  value,
  onDecrease,
  onIncrease,
}: {
  /** Current quantity value. */
  readonly value: number;
  /** Decrement callback. */
  readonly onDecrease: () => void;
  /** Increment callback. */
  readonly onIncrease: () => void;
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDecrease}
        className={
          "size-12 rounded-xl border border-border bg-background flex " +
          "items-center justify-center text-lg font-bold hover:bg-muted " +
          "active:scale-95 transition-all shadow-xs"
        }
        aria-label="Giảm số lượng"
      >
        <Minus className="size-5" />
      </button>
      <span className="min-w-[48px] text-center text-lg sm:text-xl font-bold">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        className={
          "size-12 rounded-xl border border-border bg-background flex " +
          "items-center justify-center text-lg font-bold hover:bg-muted " +
          "active:scale-95 transition-all shadow-xs"
        }
        aria-label="Tăng số lượng"
      >
        <Plus className="size-5" />
      </button>
    </div>
  );
}

/** Full-height sticky bottom action bar with live price display. */
export function ModalStickyFooter({
  primaryText,
  onPrimaryClick,
  
  disabled,
}: {
  /** Button title with computed total. */
  readonly primaryText: string;
  /** Primary submission handler. */
  readonly onPrimaryClick: () => void;
  /** Cancel handler. */
  readonly onCancelClick: () => void;
  /** Optional disabled flag. */
  readonly disabled?: boolean;
}): React.JSX.Element {
  return (
    <div
      className={
        "p-4 sm:p-6 border-t border-border/80 bg-background/95 " +
        "backdrop-blur-md flex items-center justify-end gap-3"
      }
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onPrimaryClick}
        className={
          "h-12 px-6 rounded-2xl bg-primary text-primary-foreground " +
          "font-bold text-sm sm:text-base shadow-lg hover:bg-primary/90 " +
          "disabled:opacity-50 active:scale-[0.99] transition-all"
        }
      >
        {primaryText}
      </button>
    </div>
  );
}

const SERVICE_CALL_PRESETS = [
  { label: "Châm thêm nước dùng / nước lẩu", icon: "🍲" },
  { label: "Thêm đá lạnh & nước lọc", icon: "🧊" },
  { label: "Lấy thêm chén, đĩa, đũa muỗng", icon: "🥢" },
  { label: "Thêm khăn lạnh & giấy ăn", icon: "🧻" },
  { label: "Hỗ trợ chỉnh nhiệt độ bếp lẩu", icon: "⚡" },
  { label: "Yêu cầu thanh toán tiền mặt tại bàn", icon: "💵" },
] as const;

/** Modal dialog allowing seated diners to quickly summon staff for assistance. */
export function ServiceRequestDialog({
  open,
  onOpenChange,
  tableNumber,
  onSubmit,
}: {
  /** Modal open visibility state. */
  readonly open: boolean;
  /** Modal visibility change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Seated dining table number string. */
  readonly tableNumber: string;
  /** Service request submission callback. */
  readonly onSubmit: (requestType: string) => void;
}): React.JSX.Element {
  const [selectedPreset, setSelectedPreset] = useState<string>(
    SERVICE_CALL_PRESETS[0].label,
  );
  const [customNote, setCustomNote] = useState<string>("");

  /** Submits the selected service call and closes modal. */
  function handleSend(): void {
    const note = customNote.trim();
    const finalRequest = note.length > 0
      ? `${selectedPreset} (${note})`
      : selectedPreset;
    onSubmit(finalRequest);
    setCustomNote("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gọi nhân viên phục vụ — Bàn {tableNumber}</DialogTitle>
          <DialogDescription>
            Chọn yêu cầu cần hỗ trợ nhanh, đội ngũ phục vụ
            sẽ đến bàn của quý khách
            ngay lập tức.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SERVICE_CALL_PRESETS.map((item) => {
              const isSelected = selectedPreset === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedPreset(item.label)}
                  className={
                    "flex items-center gap-2.5 p-3 rounded-xl border text-left " +
                    "transition-all text-xs sm:text-sm font-semibold " +
                    (isSelected
                      ? "border-primary bg-primary/10 text-primary " +
                        "ring-2 ring-primary/20 shadow-xs"
                      : "border-border/80 bg-background hover:bg-muted text-foreground")
                  }
                >
                  <span className="text-base shrink-0">{item.icon}</span>
                  <span className="leading-tight">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5 mt-1">
            <label
              htmlFor="custom-service-note"
              className="text-xs font-semibold text-muted-foreground"
            >
              Ghi chú thêm cho nhân viên (tùy chọn):
            </label>
            <input
              id="custom-service-note"
              type="text"
              placeholder="Nhập yêu cầu cụ thể cho nhân viên..."
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              className={
                "h-10 px-3 rounded-xl border border-border/80 bg-background " +
                "text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 " +
                "focus:ring-primary/30"
              }
            />
          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleSend}>
            Gửi yêu cầu phục vụ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Single upcoming restaurant event item rendered inside UpcomingEventsShowcase. */
export interface UpcomingEventItem {
  /** Unique event key. */
  readonly id: string;
  /** Event headline. */
  readonly title: string;
  /** Time window / recurring schedule badge text. */
  readonly scheduleText: string;
  /** Branch scope label (e.g. Toàn hệ thống). */
  readonly locationText: string;
  /** Editorial overview of the experience or promotion. */
  readonly description: string;
  /** Tangible guest benefit displayed in the card footer. */
  readonly perkText: string;
  /** High-resolution atmospheric showcase image URL. */
  readonly imageUrl: string;
}

/**
 * Modern spacious 3-column showcase of upcoming restaurant events and seasonal
 * dining highlights inviting off-site guests to visit in person.
 */
export function UpcomingEventsShowcase({
  heading,
  subtitle,
  events,
  actionLabel,
  onAction,
}: {
  /** Section title. */
  readonly heading: string;
  /** Supporting summary below title. */
  readonly subtitle: string;
  /** Upcoming events displayed in the grid. */
  readonly events: readonly UpcomingEventItem[];
  /** Optional top-right action button label. */
  readonly actionLabel?: string;
  /** Optional top-right action handler. */
  readonly onAction?: () => void;
}): React.JSX.Element {
  return (
    <section className="flex flex-col gap-5 sm:gap-6">
      <div
        className={
          "flex flex-col sm:flex-row sm:items-end justify-between gap-4 " +
          "px-1"
        }
      >
        <div className="flex flex-col gap-1.5">
          <h2
            className={
              "text-xl sm:text-2xl font-extrabold tracking-tight text-foreground"
            }
          >
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            {subtitle}
          </p>
        </div>
        {actionLabel && onAction ? (
          <Button variant="outline" size="lg" onClick={onAction}>
            <span>{actionLabel}</span>
            <ArrowRight className="size-4" />
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {events.map((ev) => (
          <article
            key={ev.id}
            className={
              "group rounded-2xl border border-border/80 bg-card overflow-hidden " +
              "shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col"
            }
          >
            <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-muted">
              <img
                src={ev.imageUrl}
                alt={ev.title}
                loading="lazy"
                className={
                  "w-full h-full object-cover transition-transform duration-500 " +
                  "group-hover:scale-105"
                }
              />
              <div
                className={
                  "absolute inset-0 bg-gradient-to-t from-black/75 " +
                  "via-black/20 to-transparent"
                }
              />
              <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap gap-2">
                <span
                  className={
                    "inline-flex items-center gap-1.5 rounded-full " +
                    "bg-background/95 backdrop-blur-md px-3 py-1.5 text-xs " +
                    "font-bold text-foreground shadow-sm"
                  }
                >
                  <CalendarDays className="size-3.5" />
                  <span>{ev.scheduleText}</span>
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span
                  className={
                    "text-xs font-semibold uppercase tracking-wider " +
                    "text-muted-foreground"
                  }
                >
                  {ev.locationText}
                </span>
                <h3
                  className={
                    "text-lg sm:text-xl font-extrabold tracking-tight " +
                    "text-foreground leading-snug"
                  }
                >
                  {ev.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div
                className={
                  "rounded-xl bg-muted/60 border border-border/70 px-4 py-3 " +
                  "text-xs sm:text-sm font-semibold text-foreground leading-relaxed"
                }
              >
                {ev.perkText}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/**
 * Clean spacious 3-step guide explaining how dine-in table ordering works
 * (staff welcomes -> scans dynamic table QR or hands tablet -> orders & pays).
 */
export function DineInStepsStrip(): React.JSX.Element {
  const steps = [
    {
      num: "01",
      title: "Nhân viên đón tiếp & mở bàn",
      desc:
        "Lễ tân hoặc phục vụ sắp xếp chỗ ngồi " +
        "và kích hoạt phiên phục vụ " +
        "riêng cho bàn của quý khách.",
    },
    {
      num: "02",
      title: "Quét QR tại bàn hoặc dùng Tablet",
      desc:
        "Nhân viên cung cấp Tablet đã mở sẵn bàn " +
        "hoặc mã QR riêng của phiên " +
        "để mở khóa giỏ hàng gọi món.",
    },
    {
      num: "03",
      title: "Gọi món theo đợt & Thanh toán VietQR",
      desc:
        "Đơn truyền thẳng xuống Bếp KDS theo thời " +
        "gian thực, xem hóa đơn " +
        "tổng hợp và tất toán nhanh tại bàn.",
    },
  ] as const;

  return (
    <section
      className={
        "rounded-3xl border border-border/80 bg-muted/35 p-6 sm:p-8 shadow-xs"
      }
    >
      <div className="flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-col gap-1">
          <span
            className={
              "text-xs font-bold uppercase tracking-wider text-muted-foreground"
            }
          >
            Trải nghiệm dùng bữa thông minh
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Quy trình Gọi món tại Bàn Chuẩn Nhà hàng
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {steps.map((st) => (
            <div
              key={st.num}
              className={
                "rounded-2xl border border-border/70 bg-card p-5 sm:p-6 " +
                "flex flex-col gap-2.5 shadow-xs"
              }
            >
              <span
                className={
                  "inline-flex w-fit items-center justify-center rounded-xl " +
                  "bg-muted px-3 py-1 text-sm font-black tracking-widest " +
                  "text-foreground"
                }
              >
                {st.num}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                {st.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {st.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Informative spacious banner displayed at the top of /menu when accessed
 * off-site without an active dining session QR token.
 */
export function ReadOnlyPreviewBanner(): React.JSX.Element {
  return (
    <div
      className={
        "rounded-2xl border border-border/80 bg-muted/45 px-5 py-4 " +
        "sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center " +
        "justify-between gap-4 shadow-xs"
      }
    >
      <div className="flex items-start sm:items-center gap-3.5">
        <div
          className={
            "size-11 rounded-xl bg-background border border-border/80 " +
            "flex items-center justify-center shrink-0 shadow-xs text-foreground"
          }
        >
          <Eye className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <strong className="text-base sm:text-lg font-bold text-foreground">
            Chế độ Xem thực đơn tham khảo
          </strong>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Bạn đang xem trước món ăn &amp; bảng giá tại nhà.
            Để đặt món, vui lòng
            đến nhà hàng và quét mã QR tại bàn do nhân viên cung cấp.
          </p>
        </div>
      </div>

      <span
        className={
          "inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-background " +
          "border border-border/80 text-xs sm:text-sm font-semibold " +
          "text-foreground shrink-0 shadow-xs w-fit"
        }
      >
        <QrCode className="size-4" />
        <span>Chỉ xem · Quét QR tại bàn để gọi món</span>
      </span>
    </div>
  );
}
