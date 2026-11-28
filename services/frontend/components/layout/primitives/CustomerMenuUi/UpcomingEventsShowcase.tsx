import { Calendar, MapPin, Ticket } from "lucide-react";

/** Event card data structure for UpcomingEventsShowcase. */
export interface UpcomingEventItem {
  /** Optional unique event identifier. */
  readonly id?: string;
  /** Event title headline. */
  readonly title: string;
  /** Date range or single date string (legacy prop). */
  readonly date?: string;
  /** Schedule description text (customer homepage prop). */
  readonly scheduleText?: string;
  /** Venue location string (legacy prop). */
  readonly location?: string;
  /** Venue location label (customer homepage prop). */
  readonly locationText?: string;
  /** Optional description body text. */
  readonly description?: string;
  /** Optional guest perk badge copy. */
  readonly perkText?: string;
  /** Full background image URL. */
  readonly imageUrl: string;
  /** Optional external link or anchor target. */
  readonly link?: string;
}

/** Props accepted by UpcomingEventsShowcase. */
export interface UpcomingEventsShowcaseProps {
  /** Optional section heading override. */
  readonly heading?: string;
  /** Optional section subtitle description. */
  readonly subtitle?: string;
  /** Optional custom events array override. */
  readonly events?: readonly UpcomingEventItem[];
  /** Optional primary call-to-action label. */
  readonly actionLabel?: string;
  /** Optional call-to-action callback handler. */
  readonly onAction?: () => void;
}

/**
 * Upcoming events promo strip with horizontal scrollable cards. Displays event
 * cards with image, schedule, location, perks, and optional CTA action.
 */
export function UpcomingEventsShowcase({
  heading = "Sự kiện sắp tới",
  subtitle,
  events = DEFAULT_EVENTS,
  actionLabel,
  onAction,
}: UpcomingEventsShowcaseProps = {}): React.JSX.Element {
  return (
    <section
      className="border-border/80 bg-background/80 rounded-2xl border p-4 sm:p-6"
      aria-label={heading}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-foreground text-lg font-bold sm:text-xl">
            <Calendar className="mr-2 inline size-5" aria-hidden="true" />
            {heading}
          </h2>
          {subtitle ? (
            <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
              {subtitle}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-xs sm:text-sm">
            {events.length} sự kiện
          </span>
          {actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              className={
                "bg-primary text-primary-foreground rounded-xl px-4 py-2 " +
                "text-xs font-semibold transition-all hover:opacity-90 sm:text-sm"
              }
            >
              {actionLabel}
            </button>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="flex min-w-max gap-4">
          {events.map((event, idx) => {
            const schedule = event.scheduleText ?? event.date ?? "";
            const venue = event.locationText ?? event.location ?? "";
            const cardBody = (
              <>
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={event.imageUrl}
                    alt=""
                    className={
                      "h-full w-full object-cover " +
                      "transition-transform duration-300 hover:scale-105"
                    }
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="text-foreground line-clamp-1 text-sm font-semibold sm:text-base">
                    {event.title}
                  </h3>
                  {event.description ? (
                    <p className="text-muted-foreground line-clamp-2 text-xs">
                      {event.description}
                    </p>
                  ) : null}
                  {schedule ? (
                    <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <Calendar
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{schedule}</span>
                    </div>
                  ) : null}
                  {venue ? (
                    <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="line-clamp-1">{venue}</span>
                    </div>
                  ) : null}
                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <Ticket
                      className="text-primary/80 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-primary text-xs font-semibold sm:text-sm">
                      {event.perkText ?? "Xem chi tiết & ưu đãi"}
                    </span>
                  </div>
                </div>
              </>
            );

            const cardClass =
              "flex w-[280px] flex-shrink-0 flex-col overflow-hidden " +
              "border-border/80 bg-background rounded-xl border " +
              "hover:border-primary/40 shadow-sm transition-all";

            if (event.link) {
              return (
                <a
                  key={event.id ?? `${event.title}-${idx}`}
                  href={event.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cardClass}
                  aria-label={`Xem chi tiết: ${event.title}`}
                >
                  {cardBody}
                </a>
              );
            }

            return (
              <article
                key={event.id ?? `${event.title}-${idx}`}
                className={cardClass}
              >
                {cardBody}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const DEFAULT_EVENTS: readonly UpcomingEventItem[] = [
  {
    id: "evt-1",
    title: "Lễ Hội Ẩm Thực Miền Nam",
    date: "15 - 17/12/2026",
    location: "Quận 1, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1543218024-57a70143c369?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
  {
    id: "evt-2",
    title: "Đêm Lẩu Nấm & Hải Sản Tươi Sống",
    date: "22/12/2026",
    location: "Quận 3, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1585478259715-4d9f8c4a837d?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
  {
    id: "evt-3",
    title: "Gala Dinner Năm Mới",
    date: "31/12/2026",
    location: "Quận 1, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
];
