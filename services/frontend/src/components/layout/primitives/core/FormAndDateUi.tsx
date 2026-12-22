import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
} from "lucide-react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Centered empty-state placeholder with title, copy and optional action. */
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
      <Card className="border-border/80 border shadow-xs">
        <CardContent>
          <div className="flex flex-col items-center gap-4 px-4 py-8 text-center sm:px-6">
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
  /** Width preset: md for standard forms, lg/xl for wide multi-column tables. */
  readonly size?: "md" | "lg" | "xl";
}): React.JSX.Element {
  const widthCls =
    size === "xl"
      ? "w-[96vw] max-w-[1200px] sm:max-w-[1200px] p-5 sm:p-6 gap-4"
      : size === "lg"
        ? "w-[92vw] max-w-5xl sm:max-w-5xl p-6 sm:p-8 gap-5"
        : "sm:max-w-xl p-6 sm:p-7 gap-5";
  const bodyCls =
    "min-w-0 max-h-[72vh] overflow-y-auto pr-1 [&_input]:h-10 [&_input]:text-sm " +
    "[&_label]:text-sm [&_label]:font-semibold";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={widthCls}>
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-extrabold sm:text-2xl">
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

/**
 * Enlarged readable tab strip & card header styling wrapper for backoffice
 * tabs.
 */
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
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  );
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
    <p className="text-destructive text-xs font-medium sm:text-sm">{message}</p>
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
              ? "text-foreground font-medium tabular-nums"
              : "text-muted-foreground"
          }
        >
          {value.trim().length > 0 ? formatYmdToVn(value) : placeholder}
        </span>
        <CalendarDays className="text-muted-foreground size-4 shrink-0" />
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
              <span className="text-foreground text-sm font-bold">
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
                  className="text-muted-foreground text-xs font-semibold"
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
