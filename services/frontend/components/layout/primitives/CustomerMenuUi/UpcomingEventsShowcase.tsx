import { Calendar, MapPin, Ticket } from "lucide-react";

/** Event card data structure for UpcomingEventsShowcase. */
export interface UpcomingEventItem {
  /** Event title headline. */
  readonly title: string;
  /** Date range or single date string. */
  readonly date: string;
  /** Venue location string. */
  readonly location: string;
  /** Full background image URL. */
  readonly imageUrl: string;
  /** External link or anchor target. */
  readonly link: string;
}

/**
 * Upcoming events promo strip with horizontal scrollable cards. Displays event
 * cards with image, date, location, and CTA link.
 */
export function UpcomingEventsShowcase({
  events = DEFAULT_EVENTS,
}: {
  /** Optional custom events array override. */
  readonly events?: readonly UpcomingEventItem[];
} = {}): React.JSX.Element {
  return (
    <section
      className="border-border/80 bg-background/80 rounded-2xl border p-4 sm:p-6"
      aria-label="Sự kiện sắp tới"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-foreground text-lg font-bold sm:text-xl">
          <Calendar className="mr-2 inline size-5" aria-hidden="true" />
          Sự kiện sắp tới
        </h2>
        <span className="text-muted-foreground text-xs sm:text-sm">
          {events.length} sự kiện
        </span>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="flex min-w-max gap-4">
          {events.map((event, idx) => (
            <a
              key={event.title + idx}
              href={event.link}
              target="_blank"
              rel="noopener noreferrer"
              className={
                "flex w-[280px] flex-shrink-0 flex-col overflow-hidden " +
                "border-border/80 bg-background rounded-xl border " +
                "hover:border-primary/40 shadow-sm " +
                "transition-all"
              }
              aria-label={`Xem chi tiết: ${event.title}`}
            >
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
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{event.date}</span>
                </div>
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="line-clamp-1">{event.location}</span>
                </div>
                <div className="mt-auto flex items-center gap-2 pt-2">
                  <Ticket
                    className="text-primary/80 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-primary text-xs font-semibold sm:text-sm">
                    Xem chi tiết & đặt vé
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

const DEFAULT_EVENTS = [
  {
    title: "Lễ Hội Ẩm Thực Miền Nam",
    date: "15 - 17/12/2024",
    location: "Quận 1, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1543218024-57a70143c369?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
  {
    title: "Workshop Làm Bánh Mì Thủ Công",
    date: "22/12/2024",
    location: "Quận 3, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1585478259715-4d9f8c4a837d?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
  {
    title: "Gala Dinner Năm Mới 2025",
    date: "31/12/2024",
    location: "Quận 1, TP.HCM",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
      "w=400&h=250&fit=crop",
    link: "#",
  },
] as const;
