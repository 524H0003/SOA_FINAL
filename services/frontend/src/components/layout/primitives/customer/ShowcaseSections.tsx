import { ArrowRight, CalendarDays, QrCode } from "lucide-react";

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
          "flex flex-col justify-between gap-4 sm:flex-row sm:items-end " +
          "px-1"
        }
      >
        <div className="flex flex-col gap-1.5">
          <h2
            className={
              "text-foreground text-xl font-extrabold tracking-tight sm:text-2xl"
            }
          >
            {heading}
          </h2>
          <p className="text-muted-foreground max-w-2xl text-sm sm:text-base">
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

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {events.map((ev) => (
          <article
            key={ev.id}
            className={
              "group border-border/80 bg-card overflow-hidden rounded-2xl border " +
              "flex flex-col shadow-xs transition-all duration-300 hover:shadow-lg"
            }
          >
            <div className="bg-muted relative h-48 w-full overflow-hidden sm:h-52">
              <img
                src={ev.imageUrl}
                alt={ev.title}
                loading="lazy"
                className={
                  "h-full w-full object-cover transition-transform duration-500 " +
                  "group-hover:scale-105"
                }
              />
              <div
                className={
                  "absolute inset-0 bg-gradient-to-t from-black/75 " +
                  "via-black/20 to-transparent"
                }
              />
              <div className="absolute right-4 bottom-3.5 left-4 flex flex-wrap gap-2">
                <span
                  className={
                    "inline-flex items-center gap-1.5 rounded-full " +
                    "bg-background/95 px-3 py-1.5 text-xs backdrop-blur-md " +
                    "text-foreground font-bold shadow-sm"
                  }
                >
                  <CalendarDays className="size-3.5" />
                  <span>{ev.scheduleText}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
              <div className="flex flex-col gap-2">
                <span
                  className={
                    "text-xs font-semibold tracking-wider uppercase " +
                    "text-muted-foreground"
                  }
                >
                  {ev.locationText}
                </span>
                <h3
                  className={
                    "text-lg font-extrabold tracking-tight sm:text-xl " +
                    "text-foreground leading-snug"
                  }
                >
                  {ev.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div
                className={
                  "bg-muted/60 border-border/70 rounded-xl border px-4 py-3 " +
                  "text-foreground text-xs leading-relaxed font-semibold sm:text-sm"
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
        "border-border/80 bg-muted/35 rounded-3xl border p-6 shadow-xs sm:p-8"
      }
    >
      <div className="flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-col gap-1">
          <span
            className={
              "text-muted-foreground text-xs font-bold tracking-wider uppercase"
            }
          >
            Trải nghiệm dùng bữa thông minh
          </span>
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Quy trình Gọi món tại Bàn Chuẩn Nhà hàng
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
          {steps.map((st) => (
            <div
              key={st.num}
              className={
                "border-border/70 bg-card rounded-2xl border p-5 sm:p-6 " +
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
              <h3 className="text-foreground text-base font-bold sm:text-lg">
                {st.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {st.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Compact strip displayed on /menu when browsed without an active table QR. */
export function ReadOnlyPreviewBanner(): React.JSX.Element {
  return (
    <div
      className={
        "border-border/70 bg-muted/40 rounded-xl border px-3.5 py-2 " +
        "text-muted-foreground flex items-center gap-2 text-xs sm:text-sm"
      }
    >
      <QrCode className="size-4 shrink-0" />
      <span>Quét mã QR tại bàn để gọi món</span>
    </div>
  );
}
