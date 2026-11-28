/** Props accepted by ModalStickyFooter. */
export interface ModalStickyFooterProps {
  /** Button title with computed total. */
  readonly primaryText: string;
  /** Primary submission handler. */
  readonly onPrimaryClick: () => void;
  /** Optional secondary cancel button handler. */
  readonly onCancelClick?: () => void;
  /** Optional cancel button label. */
  readonly cancelText?: string;
  /** Optional disabled flag. */
  readonly disabled?: boolean;
}

/** Full-height sticky bottom action bar with optional cancel and live total. */
export function ModalStickyFooter({
  primaryText,
  onPrimaryClick,
  onCancelClick,
  cancelText = "Hủy",
  disabled,
}: ModalStickyFooterProps): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-background/95 border-t p-4 sm:p-6 " +
        "flex items-center justify-end gap-3 backdrop-blur-md"
      }
    >
      {onCancelClick ? (
        <button
          type="button"
          onClick={onCancelClick}
          className={
            "border-border text-foreground hover:bg-muted h-12 rounded-2xl " +
            "border px-5 text-sm font-semibold transition-all sm:text-base"
          }
        >
          {cancelText}
        </button>
      ) : null}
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
