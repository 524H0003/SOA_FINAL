import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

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
