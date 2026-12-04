import {
  Check,
  Minus,
  Plus,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";


import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";






/** Dialog content wrapper that gives dish customization forms more room. */
export function SpaciousCustomDialogContent({
  children,
}: {
  /** Modal body elements. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <DialogContent
      className={
        "w-full sm:max-w-xl max-h-[92vh] overflow-y-auto " +
        "p-6 sm:p-8 rounded-3xl gap-6"
      }
    >
      {children}
    </DialogContent>
  );
}

/** Large touch-target radio choice card for dish modifiers. */
export function ModifierChoiceCard({
  name,
  priceDeltaText,
  isSelected,
  onClick,
}: {
  /** Modifier display name. */
  readonly name: string;
  /** Price delta label (+19.000 đ or Giá chuẩn). */
  readonly priceDeltaText: string;
  /** Active selection flag. */
  readonly isSelected: boolean;
  /** Selection callback handler. */
  readonly onClick: () => void;
}): React.JSX.Element {
  const cardCls = isSelected
    ? "flex items-center justify-between min-h-[56px] px-4 py-3 rounded-2xl " +
      "border-2 border-primary bg-primary/5 text-foreground shadow-xs " +
      "cursor-pointer transition-all"
    : "flex items-center justify-between min-h-[56px] px-4 py-3 rounded-2xl " +
      "border border-border/80 bg-card hover:bg-muted/40 text-muted-foreground " +
      "cursor-pointer transition-all";

  const radioCircleCls = isSelected
    ? "size-5 rounded-full border-2 border-primary flex items-center " +
      "justify-center bg-primary text-primary-foreground"
    : "size-5 rounded-full border-2 border-muted-foreground/40";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onClick();
        }
      }}
      className={cardCls}
    >
      <span className="text-sm sm:text-base font-semibold text-foreground">
        {name}
      </span>
      <div className="flex items-center gap-3 shrink-0">
        {priceDeltaText && priceDeltaText.length > 0 ? (
          <span
            className={
              "text-xs sm:text-sm font-bold text-foreground bg-muted/60 " +
              "px-2.5 py-1 rounded-lg border border-border/50"
            }
          >
            {priceDeltaText}
          </span>
        ) : null}
        <span className={radioCircleCls}>
          {isSelected ? <Check className="size-3.5 stroke-[3]" /> : null}
        </span>
      </div>
    </div>
  );
}

/** Large touch-friendly counter stepper with 48px touch targets. */
export function LargeTouchStepper({
  value,
  onDecrease,
  onIncrease,
}: {
  /** Current quantity value. */
  readonly value: number;
  /** Decrement callback. */
  readonly onDecrease: () => void;
  /** Increment callback. */
  readonly onIncrease: () => void;
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDecrease}
        className={
          "size-12 rounded-xl border border-border bg-background flex " +
          "items-center justify-center text-lg font-bold hover:bg-muted " +
          "active:scale-95 transition-all shadow-xs"
        }
        aria-label="Giảm số lượng"
      >
        <Minus className="size-5" />
      </button>
      <span className="min-w-[48px] text-center text-lg sm:text-xl font-bold">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        className={
          "size-12 rounded-xl border border-border bg-background flex " +
          "items-center justify-center text-lg font-bold hover:bg-muted " +
          "active:scale-95 transition-all shadow-xs"
        }
        aria-label="Tăng số lượng"
      >
        <Plus className="size-5" />
      </button>
    </div>
  );
}

/** Full-height sticky bottom action bar with live price display. */
export function ModalStickyFooter({
  primaryText,
  onPrimaryClick,
  
  disabled,
}: {
  /** Button title with computed total. */
  readonly primaryText: string;
  /** Primary submission handler. */
  readonly onPrimaryClick: () => void;
  /** Cancel handler. */
  readonly onCancelClick: () => void;
  /** Optional disabled flag. */
  readonly disabled?: boolean;
}): React.JSX.Element {
  return (
    <div
      className={
        "p-4 sm:p-6 border-t border-border/80 bg-background/95 " +
        "backdrop-blur-md flex items-center justify-end gap-3"
      }
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onPrimaryClick}
        className={
          "h-12 px-6 rounded-2xl bg-primary text-primary-foreground " +
          "font-bold text-sm sm:text-base shadow-lg hover:bg-primary/90 " +
          "disabled:opacity-50 active:scale-[0.99] transition-all"
        }
      >
        {primaryText}
      </button>
    </div>
  );
}

const SERVICE_CALL_PRESETS = [
  { label: "Châm thêm nước dùng / nước lẩu", icon: "🍲" },
  { label: "Thêm đá lạnh & nước lọc", icon: "🧊" },
  { label: "Lấy thêm chén, đĩa, đũa muỗng", icon: "🥢" },
  { label: "Thêm khăn lạnh & giấy ăn", icon: "🧻" },
  { label: "Hỗ trợ chỉnh nhiệt độ bếp lẩu", icon: "⚡" },
  { label: "Yêu cầu thanh toán tiền mặt tại bàn", icon: "💵" },
] as const;

/** Modal dialog allowing seated diners to quickly summon staff for assistance. */
export function ServiceRequestDialog({
  open,
  onOpenChange,
  tableNumber,
  onSubmit,
}: {
  /** Modal open visibility state. */
  readonly open: boolean;
  /** Modal visibility change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Seated dining table number string. */
  readonly tableNumber: string;
  /** Service request submission callback. */
  readonly onSubmit: (requestType: string) => void;
}): React.JSX.Element {
  const [selectedPreset, setSelectedPreset] = useState<string>(
    SERVICE_CALL_PRESETS[0].label,
  );
  const [customNote, setCustomNote] = useState<string>("");

  /** Submits the selected service call and closes modal. */
  function handleSend(): void {
    const note = customNote.trim();
    const finalRequest = note.length > 0
      ? `${selectedPreset} (${note})`
      : selectedPreset;
    onSubmit(finalRequest);
    setCustomNote("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gọi nhân viên phục vụ — Bàn {tableNumber}</DialogTitle>
          <DialogDescription>
            Chọn yêu cầu cần hỗ trợ nhanh, đội ngũ phục vụ
            sẽ đến bàn của quý khách
            ngay lập tức.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SERVICE_CALL_PRESETS.map((item) => {
              const isSelected = selectedPreset === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedPreset(item.label)}
                  className={
                    "flex items-center gap-2.5 p-3 rounded-xl border text-left " +
                    "transition-all text-xs sm:text-sm font-semibold " +
                    (isSelected
                      ? "border-primary bg-primary/10 text-primary " +
                        "ring-2 ring-primary/20 shadow-xs"
                      : "border-border/80 bg-background hover:bg-muted text-foreground")
                  }
                >
                  <span className="text-base shrink-0">{item.icon}</span>
                  <span className="leading-tight">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5 mt-1">
            <label
              htmlFor="custom-service-note"
              className="text-xs font-semibold text-muted-foreground"
            >
              Ghi chú thêm cho nhân viên (tùy chọn):
            </label>
            <input
              id="custom-service-note"
              type="text"
              placeholder="Nhập yêu cầu cụ thể cho nhân viên..."
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              className={
                "h-10 px-3 rounded-xl border border-border/80 bg-background " +
                "text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 " +
                "focus:ring-primary/30"
              }
            />
          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleSend}>
            Gửi yêu cầu phục vụ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Single upcoming restaurant event item rendered inside UpcomingEventsShowcase. */