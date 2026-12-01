import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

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

/**
 * Visual hero banner sourced from live campaign data or its neutral empty
 * state.
 */
export function HeroShowcase({
  slides,
  actions,
}: {
  /** Live campaign slides, or a neutral empty-state slide. */
  readonly slides: readonly HeroSlideItem[];
  /** Call to action buttons. */
  readonly actions?: React.ReactNode;
}): React.JSX.Element | null {
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    if (isPaused || slides.length < 2) {
      return;
    }
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const currentSlide =
    slides.length > 0 ? slides.at(slideIdx % slides.length) : undefined;
  if (!currentSlide) {
    return null;
  }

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

      {slides.length > 1 ? (
        <>
          <div className="absolute top-1/2 left-3 z-20 -translate-y-1/2 sm:left-4">
            <button
              type="button"
              onClick={() =>
                setSlideIdx(
                  (prev) => (prev - 1 + slides.length) % slides.length,
                )
              }
              className={arrowBtnCls}
              aria-label="Slide trước"
            >
              <ChevronLeft className="size-5" />
            </button>
          </div>
          <div className="absolute top-1/2 right-3 z-20 -translate-y-1/2 sm:right-4">
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
              className={arrowBtnCls}
              aria-label="Slide tiếp theo"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </>
      ) : null}

      <div className="relative z-20 flex max-w-2xl flex-col gap-3">
        <div className="inline-flex items-center gap-2">
          <span className={badgeCls}>{currentSlide.badgeText}</span>
        </div>
        <h1 className={titleCls}>{currentSlide.title}</h1>
        <p className="max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
          {currentSlide.subtitle}
        </p>
        {actions ? (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {actions}
          </div>
        ) : null}
      </div>

      {/* Slide Dots Indicator */}
      {slides.length > 1 ? (
        <div className="absolute right-6 bottom-5 z-20 flex items-center gap-2">
          {slides.map((slide, idx) => (
            <button
              key={`${slide.title}-${idx}`}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`Chuyển tới slide ${idx + 1}`}
              className={
                "h-2 cursor-pointer rounded-full transition-all " +
                (idx === slideIdx
                  ? "w-7 bg-white"
                  : "w-2 bg-white/40 hover:bg-white/70")
              }
            />
          ))}
        </div>
      ) : null}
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
