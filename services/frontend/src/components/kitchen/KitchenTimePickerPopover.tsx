import { Clock, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0"),
);

/** Props for KitchenTimePickerPopover component. */
export interface KitchenTimePickerPopoverProps {
  /** Current 24-hour time string in HH:MM format. */
  readonly value: string;
  /** Accessible label for the trigger button. */
  readonly ariaLabel: string;
  /** Called with HH:MM only when user clicks "Xác nhận". */
  readonly onConfirm: (hhmm: string) => void;
}

/**
 * Modern 24-hour scrollable time picker (no SA/CH) with X cancel & Xác nhận
 * confirm.
 *
 * @param props - The component props.
 * @returns A React element rendering the time picker popover.
 */
export function KitchenTimePickerPopover({
  value,
  ariaLabel,
  onConfirm,
}: KitchenTimePickerPopoverProps): React.JSX.Element {
  const [open, setOpen] = useState<boolean>(false);
  const [draftHour, setDraftHour] = useState<string>("00");
  const [draftMinute, setDraftMinute] = useState<string>("00");
  const hourListRef = useRef<HTMLDivElement | null>(null);
  const minuteListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const [h, m] = value.split(":");
    const nextH = HOURS_24.includes(h ?? "") ? (h ?? "00") : "00";
    const nextM = MINUTES_60.includes(m ?? "") ? (m ?? "00") : "00";
    setDraftHour(nextH);
    setDraftMinute(nextM);

    const raf = window.requestAnimationFrame(() => {
      const hEl = hourListRef.current?.querySelector<HTMLElement>(
        `[data-val="${nextH}"]`,
      );
      const mEl = minuteListRef.current?.querySelector<HTMLElement>(
        `[data-val="${nextM}"]`,
      );
      hEl?.scrollIntoView({ block: "center" });
      mEl?.scrollIntoView({ block: "center" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, value]);

  function handleConfirm(): void {
    onConfirm(`${draftHour}:${draftMinute}`);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={ariaLabel}
        className={
          "border-border bg-background text-foreground hover:bg-muted/60 " +
          "inline-flex h-7 cursor-pointer items-center gap-1.5 " +
          "rounded-md border px-2 text-xs font-semibold tabular-nums"
        }
      >
        <span>{value}</span>
        <Clock className="text-muted-foreground size-3.5" />
      </PopoverTrigger>

      <PopoverContent align="end" className="w-52 p-3">
        <div className="mb-2 flex items-center justify-between border-b pb-2">
          <span className="text-foreground text-xs font-semibold">
            Chọn giờ (24h)
          </span>
          <button
            type="button"
            aria-label="Đóng chọn giờ"
            onClick={() => setOpen(false)}
            className={
              "text-muted-foreground hover:bg-muted hover:text-foreground " +
              "inline-flex size-6 cursor-pointer items-center " +
              "justify-center rounded-md"
            }
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col">
            <span className="text-muted-foreground mb-1 text-center text-[11px] font-medium">
              Giờ
            </span>
            <div
              ref={hourListRef}
              className={
                "bg-muted/20 [&::-webkit-scrollbar-thumb]:bg-foreground/20 " +
                "h-44 [scrollbar-width:thin] overflow-y-auto rounded-md " +
                "border p-1 [&::-webkit-scrollbar]:w-1 " +
                "[&::-webkit-scrollbar-thumb]:rounded-full"
              }
            >
              {HOURS_24.map((h) => (
                <button
                  key={h}
                  type="button"
                  data-val={h}
                  onClick={() => setDraftHour(h)}
                  className={
                    "flex w-full cursor-pointer items-center justify-center " +
                    "rounded py-1.5 text-sm font-medium tabular-nums " +
                    "transition-colors " +
                    (draftHour === h
                      ? "bg-primary text-primary-foreground font-bold"
                      : "text-foreground hover:bg-muted")
                  }
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col">
            <span className="text-muted-foreground mb-1 text-center text-[11px] font-medium">
              Phút
            </span>
            <div
              ref={minuteListRef}
              className={
                "bg-muted/20 [&::-webkit-scrollbar-thumb]:bg-foreground/20 " +
                "h-44 [scrollbar-width:thin] overflow-y-auto rounded-md " +
                "border p-1 [&::-webkit-scrollbar]:w-1 " +
                "[&::-webkit-scrollbar-thumb]:rounded-full"
              }
            >
              {MINUTES_60.map((m) => (
                <button
                  key={m}
                  type="button"
                  data-val={m}
                  onClick={() => setDraftMinute(m)}
                  className={
                    "flex w-full cursor-pointer items-center justify-center " +
                    "rounded py-1.5 text-sm font-medium tabular-nums " +
                    "transition-colors " +
                    (draftMinute === m
                      ? "bg-primary text-primary-foreground font-bold"
                      : "text-foreground hover:bg-muted")
                  }
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 border-t pt-2.5">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setOpen(false)}
          >
            Hủy
          </Button>
          <Button type="button" size="sm" onClick={handleConfirm}>
            Xác nhận
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
