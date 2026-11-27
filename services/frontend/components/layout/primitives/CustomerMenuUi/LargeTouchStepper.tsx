import { Minus, Plus } from "lucide-react";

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
          "border-border bg-background flex size-12 rounded-xl border " +
          "hover:bg-muted items-center justify-center text-lg font-bold " +
          "shadow-xs transition-all active:scale-95"
        }
        aria-label="Giảm số lượng"
      >
        <Minus className="size-5" />
      </button>
      <span className="min-w-[48px] text-center text-lg font-bold sm:text-xl">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        className={
          "border-border bg-background flex size-12 rounded-xl border " +
          "hover:bg-muted items-center justify-center text-lg font-bold " +
          "shadow-xs transition-all active:scale-95"
        }
        aria-label="Tăng số lượng"
      >
        <Plus className="size-5" />
      </button>
    </div>
  );
}
