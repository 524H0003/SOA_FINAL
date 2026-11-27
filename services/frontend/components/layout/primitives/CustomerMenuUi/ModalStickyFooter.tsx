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
  /** Optional disabled flag. */
  readonly disabled?: boolean;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-background/95 border-t p-4 sm:p-6 " +
        "flex items-center justify-end gap-3 backdrop-blur-md"
      }
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onPrimaryClick}
        className={
          "bg-primary text-primary-foreground h-12 rounded-2xl px-6 " +
          "hover:bg-primary/90 text-sm font-bold shadow-lg sm:text-base " +
          "transition-all active:scale-[0.99] disabled:opacity-50"
        }
      >
        {primaryText}
      </button>
    </div>
  );
}
