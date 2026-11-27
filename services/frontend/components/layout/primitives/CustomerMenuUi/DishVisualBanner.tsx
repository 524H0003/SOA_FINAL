import {
  Beef,
  Coffee,
  Fish,
  Flame,
  Leaf,
  Soup,
  UtensilsCrossed,
} from "lucide-react";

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
