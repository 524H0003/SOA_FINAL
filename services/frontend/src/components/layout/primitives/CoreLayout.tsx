import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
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



/** Props for centered responsive page content wrapper. */
export interface PageContainerProps {
  /** Page section content. */
  readonly children: React.ReactNode;
  /** Optional width constraint mode. */
  readonly size?: "narrow" | "medium" | "wide" | "full" | "spacious";
}

/** Provides full-width responsive padding across mobile, tablet, and PC. */
export function PageContainer({
  children,
  size = "wide",
}: PageContainerProps): React.JSX.Element {
  let widthClass = "w-full px-4 py-6 sm:px-6 lg:px-8 xl:px-10";
  if (size === "narrow") {
    widthClass = "mx-auto w-full max-w-2xl px-4 py-8 sm:px-6";
  } else if (size === "medium") {
    widthClass = "mx-auto w-full max-w-4xl px-4 py-6 sm:px-6";
  } else if (size === "spacious") {
    widthClass = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8";
  } else if (size === "full") {
    widthClass = "w-full px-4 py-6 sm:px-6 lg:px-8";
  }
  return <div className={widthClass}>{children}</div>;
}

/** Props for vertical flexbox stack container. */
export interface StackProps {
  /** Stacked child elements. */
  readonly children: React.ReactNode;
  /** Spacing scale between children. */
  readonly gap?: "xs" | "sm" | "md" | "lg";
}

/** Arranges children vertically with consistent Tailwind spacing. */
export function Stack({ children, gap = "md" }: StackProps): React.JSX.Element {
  let cls = "flex flex-col gap-4";
  if (gap === "xs") {
    cls = "flex flex-col gap-1.5";
  } else if (gap === "sm") {
    cls = "flex flex-col gap-2.5";
  } else if (gap === "lg") {
    cls = "flex flex-col gap-6";
  }
  return <div className={cls}>{children}</div>;
}

/** Props for horizontal flex row primitive. */
export interface InlineRowProps {
  /** Horizontally aligned child elements. */
  readonly children: React.ReactNode;
  /** Horizontal alignment mode. */
  readonly justify?: "start" | "between" | "end";
  /** Spacing gap between items. */
  readonly gap?: "xs" | "sm" | "md";
  /** Allow wrapping on narrow mobile screens. */
  readonly wrap?: boolean;
}

/** Arranges children on a single or wrapping horizontal baseline. */
export function InlineRow({
  children,
  justify = "start",
  gap = "sm",
  wrap = true,
}: InlineRowProps): React.JSX.Element {
  const justifyCls =
    justify === "between"
      ? "justify-between w-full"
      : justify === "end"
        ? "justify-end w-full"
        : "justify-start";
  const gapCls =
    gap === "xs" ? "gap-1.5" : gap === "md" ? "gap-4" : "gap-2.5";
  const wrapCls = wrap ? "flex-wrap" : "flex-nowrap";
  return (
    <div className={`flex items-center ${justifyCls} ${gapCls} ${wrapCls}`}>
      {children}
    </div>
  );
}

/** Props for responsive multi-column grid container. */
export interface GridLayoutProps {
  /** Grid item elements. */
  readonly children: React.ReactNode;
  /** Desktop column count. */
  readonly cols?: 2 | 3 | 4;
}

/** Responsive grid scaling cleanly from mobile 1-col up to desktop cols. */
export function GridLayout({
  children,
  cols = 3,
}: GridLayoutProps): React.JSX.Element {
  let gridCls = "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3";
  if (cols === 2) {
    gridCls = "grid grid-cols-1 gap-5 lg:grid-cols-2";
  } else if (cols === 4) {
    gridCls = "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4";
  }
  return <div className={gridCls}>{children}</div>;
}

/** Props for responsive 2-column split workspace (e.g. Cashier POS). */
export interface SplitPaneProps {
  /** Primary left column content and right sticky side panel. */
  readonly children: React.ReactNode;
}

/** Responsive 12-column workspace split collapsing cleanly on mobile/tablet. */
export function SplitPane({ children }: SplitPaneProps): React.JSX.Element {
  const cls = "grid grid-cols-1 gap-6 xl:grid-cols-12";
  return <div className={cls}>{children}</div>;
}

/** Primary left 7-column area inside SplitPane. */
export function SplitPaneMain({
  children,
}: {
  /** Main left column children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="xl:col-span-7">{children}</div>;
}

/** Secondary right 5-column panel inside SplitPane. */
export function SplitPaneSide({
  children,
}: {
  /** Right side panel children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="xl:col-span-5">{children}</div>;
}

/** Padded subtle monochrome bordered container box. */
export function SurfaceBox({
  children,
}: {
  /** Inner surface box content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3.5">{children}</div>
  );
}

/** Horizontally scrollable wrapper preventing tab bars from overflowing mobile. */
export function ScrollRow({
  children,
}: {
  /** Horizontally arranged children such as tab lists. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="max-w-full overflow-x-auto pb-1">{children}</div>;
}

/** Semantic page title heading block without raw classes in pages. */
export function PageHeading({
  title,
  description,
  actions,
}: {
  /** Main page title text. */
  readonly title: string;
  /** Subtitle context line. */
  readonly description: string;
  /** Optional right-aligned header controls. */
  readonly actions?: React.ReactNode;
}): React.JSX.Element {
  const rowCls =
    "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
  const actCls = "flex flex-wrap items-center gap-2";
  const titleCls = "text-3xl font-bold tracking-tight sm:text-4xl";
  const descCls = "text-base text-muted-foreground sm:text-lg";
  return (
    <div className={rowCls}>
      <div className="flex flex-col gap-1.5">
        <h1 className={titleCls}>{title}</h1>
        <p className={descCls}>{description}</p>
      </div>
      {actions ? <div className={actCls}>{actions}</div> : null}
    </div>
  );
}

/** Props accepted by inline SearchField input group primitive. */
export interface SearchFieldProps {
  /** Current search query text. */
  readonly value: string;
  /** Handler invoked when search text changes. */
  readonly onChange: (nextValue: string) => void;
  /** Placeholder text displayed when empty. */
  readonly placeholder: string;
  /** Expands input to fill available horizontal space. */
  readonly fullWidth?: boolean;
}

/** Responsive submit-to-search input with inline clear and Search CTA. */
export function SearchField({
  value,
  onChange,
  placeholder,
  fullWidth = false,
}: SearchFieldProps): React.JSX.Element {
  const [draft, setDraft] = useState<string>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  /** Commits typed keyword only when user submits search form. */
  function handleSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    onChange(draft.trim());
  }

  /** Clears input buffer and resets applied search filter immediately. */
  function handleClear(): void {
    setDraft("");
    onChange("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        fullWidth
          ? "flex items-center gap-2 w-full"
          : "flex items-center gap-2 w-full sm:w-auto"
      }
    >
      <div className={fullWidth ? "flex-1 min-w-0" : "w-full sm:w-64"}>
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          {draft.length > 0 || value.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Xóa từ khóa"
                onClick={handleClear}
              >
                <X className="size-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Tìm kiếm
      </Button>
    </form>
  );
}

/** Semantic muted helper text paragraph sized clearly for all ages. */
export function MutedText({
  children,
}: {
  /** Secondary muted text content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <p className="text-base text-muted-foreground">{children}</p>;
}

/** Semantic strong tabular number display for prices and counts. */
export function MetricValue({
  children,
}: {
  /** Numeric or monetary text to emphasize. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <span className="text-lg font-bold tabular-nums">{children}</span>;
}

/** Bento KPI tile card used on backoffice dashboard. */
export function KpiTile({
  label,
  value,
  hint,
  action,
  size = "default",
}: {
  /** KPI label title. */
  readonly label: string;
  /** Primary metric formatted string. */
  readonly value: string;
  /** Secondary contextual note. */
  readonly hint: string;
  /** Optional navigation action element. */
  readonly action?: React.ReactNode;
  /** Optional spacious sizing for 2x2 large dashboard layout. */
  readonly size?: "default" | "lg";
}): React.JSX.Element {
  const isLarge = size === "lg";
  const valCls = isLarge
    ? "text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums " +
      "text-foreground"
    : "text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums " +
      "text-foreground";
  const cardCls = isLarge
    ? "border border-border/70 shadow-xs transition-shadow hover:shadow-sm " +
      "min-h-44 flex flex-col justify-between"
    : "border border-border/70 shadow-xs transition-shadow hover:shadow-sm";
  const descCls = isLarge
    ? "text-xs sm:text-sm font-bold uppercase tracking-wider " +
      "text-muted-foreground"
    : "text-xs font-semibold uppercase tracking-wider text-muted-foreground";
  const hintCls = isLarge
    ? "text-sm text-muted-foreground"
    : "text-xs text-muted-foreground";

  return (
    <Card className={cardCls}>
      <CardHeader className={isLarge ? "pb-3 gap-2" : "pb-2"}>
        <CardDescription className={descCls}>{label}</CardDescription>
        <p className={valCls}>{value}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <span className={hintCls}>{hint}</span>
          {action}
        </div>
      </CardContent>
    </Card>
  );
}

/** Centered empty-state card with responsive max-width and prominent callout. */
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  /** Empty-state headline. */
  readonly title: string;
  /** Helpful guidance copy. */
  readonly description: string;
  /** Optional call-to-action button. */
  readonly action?: React.ReactNode;
  /** Optional visual icon override. */
  readonly icon?: React.ReactNode;
}): React.JSX.Element {
  const iconBoxCls =
    "flex size-14 items-center justify-center " +
    "rounded-2xl bg-primary/10 text-primary";
  const titleCls =
    "text-xl font-bold tracking-tight text-foreground sm:text-2xl";
  const descCls =
    "max-w-md text-sm text-muted-foreground sm:text-base leading-relaxed";

  return (
    <div className="mx-auto w-full max-w-xl py-6 sm:py-10">
      <Card className="border border-border/80 shadow-xs">
        <CardContent>
          <div className="flex flex-col items-center gap-4 py-8 px-4 text-center sm:px-6">
            <div className={iconBoxCls}>
              {icon ?? <UtensilsCrossed className="size-7" />}
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className={titleCls}>{title}</h2>
              <p className={descCls}>{description}</p>
            </div>
            {action ? (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {action}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Spacious centered modal container for backoffice create/edit forms, replacing
 * narrow right-edge slide-over sheets.
 */
export function CenteredFormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  /** Controls modal visibility. */
  readonly open: boolean;
  /** Open state change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Bold Vietnamese modal heading. */
  readonly title: string;
  /** Optional guidance caption below heading. */
  readonly description?: string;
  /** Scrollable form field layout inside modal body. */
  readonly children: React.ReactNode;
  /** Footer confirmation & cancel controls. */
  readonly footer: React.ReactNode;
  /** Width preset: md for standard forms, lg for multi-line procurement/receipt. */
  readonly size?: "md" | "lg";
}): React.JSX.Element {
  const widthCls =
    size === "lg"
      ? "sm:max-w-4xl p-6 sm:p-8 gap-5"
      : "sm:max-w-xl p-6 sm:p-7 gap-5";
  const bodyCls =
    "max-h-[68vh] overflow-y-auto pr-1 [&_input]:h-11 [&_input]:text-base " +
    "[&_label]:text-sm [&_label]:font-semibold";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={widthCls}>
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl sm:text-2xl font-extrabold">
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="text-sm sm:text-base">
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <div className={bodyCls}>{children}</div>
        <DialogFooter className="gap-2.5 pt-2">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Centered tabular table cell wrapper for numeric columns and headers. */
export function CenteredCell({
  children,
}: {
  /** Numeric text, input, or badge centered inside table column. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "flex w-full items-center justify-center gap-1.5 text-center tabular-nums";
  return <div className={cls}>{children}</div>;
}

/** Compact fixed-width numeric input wrapper preventing stretched table inputs. */
export function CompactNumberField({
  children,
}: {
  /** Number Input component rendered inside compact box. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "mx-auto w-28 [&_input]:h-10 [&_input]:text-center [&_input]:text-base " +
    "[&_input]:font-semibold [&_input]:tabular-nums";
  return <div className={cls}>{children}</div>;
}

/** Full-width Select trigger wrapper preventing clipped dropdown labels. */
export function FullWidthSelectBox({
  children,
}: {
  /** Select root wrapping trigger and content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "w-full [&_[data-slot=select-trigger]]:w-full " +
    "[&_[data-slot=select-trigger]]:h-11 " +
    "[&_[data-slot=select-trigger]]:text-base";
  return <div className={cls}>{children}</div>;
}

/** Enlarged readable tab strip & card header styling wrapper for backoffice tabs. */
export function LargeTabsBox({
  children,
}: {
  /** Tabs container with TabsList and TabsContent children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "[&_[data-slot=tabs-list]]:h-12 [&_[data-slot=tabs-list]]:p-1.5 " +
    "[&_[data-slot=tabs-trigger]]:h-9 [&_[data-slot=tabs-trigger]]:px-4 " +
    "[&_[data-slot=tabs-trigger]]:text-sm " +
    "sm:[&_[data-slot=tabs-trigger]]:text-base " +
    "[&_[data-slot=tabs-trigger]]:font-semibold " +
    "[&_[data-slot=card-title]]:text-lg sm:[&_[data-slot=card-title]]:text-xl " +
    "[&_[data-slot=card-title]]:font-bold " +
    "[&_[data-slot=card-description]]:text-sm " +
    "sm:[&_[data-slot=card-description]]:text-base";
  return <div className={cls}>{children}</div>;
}

/** Enlarged table typography & spacing wrapper for backoffice data tables. */
export function LargeTableBox({
  children,
}: {
  /** Data Table element rendered with clear typography. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "[&_thead_tr]:bg-muted/40 [&_th]:h-14 [&_th]:text-sm " +
    "sm:[&_th]:text-base [&_th]:font-extrabold [&_th]:text-foreground " +
    "[&_td]:py-3.5 [&_td]:text-base";
  return <div className={cls}>{children}</div>;
}

/** Responsive two-column grid for clean modal form pairs. */
export function FormTwoColGrid({
  children,
}: {
  /** Paired form fields arranged in two columns on desktop. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

/** Inline red validation error caption displayed beneath invalid form fields. */
export function FormFieldError({
  message,
}: {
  /** Validation error message; renders nothing when undefined or empty. */
  readonly message?: string;
}): React.JSX.Element | null {
  if (!message || message.trim().length === 0) {
    return null;
  }
  return (
    <p className="text-xs sm:text-sm font-medium text-destructive">{message}</p>
  );
}

/** Calendar day cell generated for DatePickerField grid. */
interface CalendarDayCell {
  /** Canonical YYYY-MM-DD value. */
  readonly ymd: string;
  /** Day of month (1..31). */
  readonly day: number;
  /** True when cell belongs to currently viewed month. */
  readonly inMonth: boolean;
}

const WEEKDAY_HEADERS: readonly string[] = [
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "CN",
];

/** Formats local Date object to YYYY-MM-DD string. */
function toYmdLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Formats YYYY-MM-DD string into DD/MM/YYYY display label. */
function formatYmdToVn(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) {
    return ymd;
  }
  const year = parts.at(0) ?? "";
  const month = parts.at(1) ?? "";
  const day = parts.at(2) ?? "";
  return `${day}/${month}/${year}`;
}

/** Builds a 42-cell Monday-first calendar grid for given year and 0-based month. */
function buildCalendarCells(
  year: number,
  month: number,
): readonly CalendarDayCell[] {
  const firstDay = new Date(year, month, 1);
  const jsWeekday = firstDay.getDay();
  const mondayOffset = jsWeekday === 0 ? 6 : jsWeekday - 1;
  const start = new Date(year, month, 1 - mondayOffset);
  const cells: CalendarDayCell[] = [];
  for (let idx = 0; idx < 42; idx += 1) {
    const cellDate = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + idx,
    );
    cells.push({
      ymd: toYmdLocal(cellDate),
      day: cellDate.getDate(),
      inMonth: cellDate.getMonth() === month,
    });
  }
  return cells;
}

/**
 * Modern rounded Vietnamese date picker popover replacing ugly browser-native
 * date dropdowns. Opens cleanly below the trigger field.
 */
export function DatePickerField({
  id,
  value,
  onChange,
  placeholder = "Chọn ngày...",
  invalid = false,
}: {
  /** Optional HTML id for label association. */
  readonly id?: string;
  /** Selected date in YYYY-MM-DD format or empty string. */
  readonly value: string;
  /** Callback invoked with YYYY-MM-DD or empty string when cleared. */
  readonly onChange: (nextYmd: string) => void;
  /** Placeholder text when no date is selected. */
  readonly placeholder?: string;
  /** Highlights field border in destructive red when validation fails. */
  readonly invalid?: boolean;
}): React.JSX.Element {
  const [open, setOpen] = useState<boolean>(false);
  const [viewDate, setViewDate] = useState<Date>(() => {
    if (value.length === 10) {
      const parsed = new Date(`${value}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    return new Date();
  });

  useEffect(() => {
    if (open && value.length === 10) {
      const parsed = new Date(`${value}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setViewDate(parsed);
      }
    }
  }, [open, value]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const todayYmd = toYmdLocal(new Date());
  const cells = useMemo(() => buildCalendarCells(year, month), [year, month]);

  const triggerCls =
    "flex h-11 w-full items-center justify-between gap-2 rounded-3xl " +
    "border bg-input/50 px-3.5 text-base transition-colors outline-none " +
    "cursor-pointer hover:bg-input/70 focus-visible:border-ring " +
    "focus-visible:ring-3 focus-visible:ring-ring/30 " +
    (invalid
      ? "border-destructive ring-3 ring-destructive/20"
      : "border-transparent");

  const popupCls =
    "w-80 rounded-3xl border border-border bg-popover p-4 " +
    "text-popover-foreground shadow-2xl ring-1 ring-foreground/5 " +
    "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95";

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger
        id={id}
        type="button"
        aria-invalid={invalid}
        className={triggerCls}
      >
        <span
          className={
            value.trim().length > 0
              ? "font-medium text-foreground tabular-nums"
              : "text-muted-foreground"
          }
        >
          {value.trim().length > 0 ? formatYmdToVn(value) : placeholder}
        </span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          side="bottom"
          sideOffset={6}
          align="start"
          className="isolate z-50"
        >
          <PopoverPrimitive.Popup className={popupCls}>
            <div className="mb-3 flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tháng trước"
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="text-sm font-bold text-foreground">
                Tháng {month + 1}, {year}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tháng sau"
                onClick={() => setViewDate(new Date(year, month + 1, 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>

            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
              {WEEKDAY_HEADERS.map((wd) => (
                <span
                  key={wd}
                  className="text-xs font-semibold text-muted-foreground"
                >
                  {wd}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isSelected = cell.ymd === value;
                const isToday = cell.ymd === todayYmd;
                const dayCls =
                  "flex size-9 items-center justify-center rounded-full " +
                  "text-sm transition-colors cursor-pointer tabular-nums " +
                  (isSelected
                    ? "bg-primary text-primary-foreground font-bold shadow-xs"
                    : isToday
                      ? "ring-1 ring-primary/45 font-bold text-foreground " +
                        "hover:bg-muted"
                      : cell.inMonth
                        ? "text-foreground hover:bg-muted font-medium"
                        : "text-muted-foreground/45 hover:bg-muted/50");
                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() => {
                      onChange(cell.ymd);
                      setOpen(false);
                    }}
                    className={dayCls}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
