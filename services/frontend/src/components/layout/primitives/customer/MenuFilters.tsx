import {
  Beef,
  Check,
  Coffee,
  Fish,
  Flame,
  Leaf,
  Search,
  Soup,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import type { OrderStatus } from "@/src/types/restaurant";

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
        "flex shrink-0 items-center gap-2 " +
        (stacked ? "w-full" : "w-full lg:w-[27rem]")
      }
    >
      <div className="min-w-0 flex-1">
        <InputGroup
          className={stacked ? "h-11 rounded-2xl" : "h-11 rounded-2xl sm:h-12"}
        >
          <InputGroupAddon>
            <Search className="text-muted-foreground size-5" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Tìm nước lẩu, thịt, hải sản..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="text-sm font-medium sm:text-base"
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
          (stacked ? "h-11 px-4" : "h-11 px-5 sm:h-12") +
          " shrink-0 rounded-2xl font-bold"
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
          : "flex flex-1 flex-wrap items-center gap-2.5"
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
                ? "h-10 rounded-xl px-4 text-sm"
                : "h-11 rounded-2xl px-5 text-sm sm:h-12 sm:text-base") +
              " font-bold whitespace-nowrap shadow-xs transition-all " +
              (isSelected
                ? "bg-primary text-primary-foreground shadow-sm ring-2 " +
                  "ring-primary/20"
                : "bg-muted/70 text-foreground/80 hover:bg-muted " +
                  "hover:text-foreground border-border/80 border")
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
      <div className="border-border/60 flex flex-col gap-3.5 border-b pb-4">
        {searchFormEl}
        {categoryListEl}
      </div>
    );
  }

  return (
    <div
      className={
        "flex flex-col items-stretch lg:flex-row lg:items-center " +
        "border-border/60 justify-between gap-4 border-b py-3 pb-5"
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
          "px-2.5 py-0.5 text-[11px] font-bold text-amber-950 " +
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
          "px-2.5 py-0.5 text-[11px] font-bold text-white " +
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
          "px-2.5 py-0.5 text-[11px] font-bold text-white " +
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
          "relative h-40 w-full overflow-hidden rounded-2xl sm:h-44 " +
          "border-border/60 bg-muted/40 border"
        }
      >
        <img src={imageUrl} alt={category} className={imgCls} loading="lazy" />
        <div
          className={
            "absolute inset-0 bg-gradient-to-t from-black/50 " +
            "pointer-events-none via-transparent to-transparent"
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
        <span>Đơn hàng này đã được hủy và hoàn nguyên liệu giữ chỗ.</span>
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
    <div className="w-full px-1 py-2 sm:px-2">
      <div className="relative grid grid-cols-4 items-start">
        {/* Continuous horizontal background line connecting centers of 4 nodes */}
        <div
          className={
            "absolute top-4 right-[12.5%] left-[12.5%] h-1 " +
            "bg-muted/80 -translate-y-1/2 rounded-full"
          }
        />

        {/* Dynamic active green fill progress line */}
        <div
          className={
            "absolute top-4 left-[12.5%] h-1 -translate-y-1/2 " +
            "rounded-full bg-emerald-500 transition-all duration-300"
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
                  "flex size-8 items-center justify-center rounded-full " +
                  "ring-card ring-4 transition-all " +
                  (isPassedOrActive
                    ? "bg-emerald-500 font-bold text-white shadow-xs"
                    : "bg-muted text-muted-foreground/60 border-border/80 border")
                }
              >
                {isPassedOrActive ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : (
                  <span className="bg-muted-foreground/40 size-2 rounded-full" />
                )}
              </div>

              <span
                className={
                  "text-center text-[11px] transition-colors sm:text-xs " +
                  "whitespace-nowrap " +
                  (isCurrent
                    ? "text-foreground font-bold"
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
