import { Check } from "lucide-react";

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
      <span className="text-foreground text-sm font-semibold sm:text-base">
        {name}
      </span>
      <div className="flex shrink-0 items-center gap-3">
        {priceDeltaText && priceDeltaText.length > 0 ? (
          <span
            className={
              "text-foreground bg-muted/60 text-xs font-bold sm:text-sm " +
              "border-border/50 rounded-lg border px-2.5 py-1"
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
