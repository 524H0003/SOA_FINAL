import {
  ArrowRight,
  CalendarDays,
  QrCode,
} from "lucide-react";

import { Button } from "@/components/ui/button";










/** Upcoming event card rendered in the customer showcase carousel. */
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
 * Compact strip displayed on /menu when browsed without an active table QR.
 */
export function ReadOnlyPreviewBanner(): React.JSX.Element {
  return (
    <div
      className={
        "rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2 " +
        "flex items-center gap-2 text-xs sm:text-sm text-muted-foreground"
      }
    >
      <QrCode className="size-4 shrink-0" />
      <span>Quét mã QR tại bàn để gọi món</span>
    </div>
  );
}