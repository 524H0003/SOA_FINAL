import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

/** Full-page dining cart view occupying 100% of the browser window. */
export function FullPageCartView({
  open,
  children,
}: {
  /** Visibility toggle. */
  readonly open: boolean;
  /** Full-page cart content. */
  readonly children: React.ReactNode;
}): React.JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={
        "fixed inset-0 z-50 flex h-dvh w-full flex-col " +
        "bg-background text-foreground overflow-hidden " +
        "animate-in fade-in duration-150"
      }
    >
      {children}
    </div>
  );
}

/** Aligned header of the full-page dining cart view matching body container. */
export function FullPageCartHeader({
  tableNumber,
  itemCount,
  onClose,
  onClearCart,
}: {
  /** Active table number. */
  readonly tableNumber?: string;
  /** Number of unique dishes in cart. */
  readonly itemCount: number;
  /** Return to menu callback. */
  readonly onClose: () => void;
  /** Optional handler to clear entire cart. */
  readonly onClearCart?: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 w-full border-b px-4 py-3.5 sm:px-6 sm:py-4 " +
        "bg-card/95 backdrop-blur-md"
      }
    >
      <div
        className={"mx-auto flex w-full max-w-4xl items-center justify-between"}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className={
              "border-border/80 bg-background size-9 rounded-xl border " +
              "text-foreground flex items-center justify-center " +
              "hover:bg-muted shadow-xs transition-all active:scale-95"
            }
            aria-label="Quay lại thực đơn"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight sm:text-lg">
                Giỏ gọi món
              </h2>
              {tableNumber ? (
                <span
                  className={
                    "bg-secondary rounded-md px-2 py-0.5 " +
                    "text-secondary-foreground text-xs font-semibold"
                  }
                >
                  Bàn {tableNumber}
                </span>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs">
              {itemCount > 0
                ? `${itemCount} món đã chọn gửi bếp`
                : "Chưa có món ăn nào trong giỏ"}
            </p>
          </div>
        </div>

        {itemCount > 0 && onClearCart ? (
          <button
            type="button"
            onClick={onClearCart}
            className={
              "text-muted-foreground hover:text-destructive text-xs " +
              "px-2 py-1 font-medium transition-colors hover:underline"
            }
          >
            Xóa tất cả
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Central scrollable container for the full-page dining cart. */
export function FullPageCartBody({
  children,
}: {
  /** Linear content sections. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {children}
      </div>
    </div>
  );
}

/** Full-width sticky checkout footer bar spanning bottom of full-page cart. */
export function FullPageCartFooter({
  primaryText,
  disabled,
  onClick,
}: {
  /** Action button title with total price. */
  readonly primaryText: string;
  /** Disabled state when cart is empty. */
  readonly disabled?: boolean;
  /** Submission click handler. */
  readonly onClick: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 w-full border-t px-4 py-4 sm:px-8 sm:py-5 " +
        "bg-background/95 backdrop-blur-md"
      }
    >
      <div className="mx-auto w-full max-w-4xl">
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={
            "bg-primary text-primary-foreground h-14 w-full rounded-2xl " +
            "hover:bg-primary/90 text-base font-bold shadow-lg " +
            "disabled:cursor-not-allowed disabled:opacity-50 " +
            "flex items-center transition-all active:scale-[0.99] " +
            "justify-center gap-2"
          }
        >
          {primaryText}
        </button>
      </div>
    </div>
  );
}

/** Button allowing diner to return to menu to add more items. */
export function AddMoreDishesButton({
  onClick,
}: {
  /** Return to menu callback. */
  readonly onClick: () => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "border-border/80 w-full rounded-xl border px-4 py-3.5 " +
        "bg-secondary/30 text-foreground hover:bg-secondary/60 " +
        "flex items-center justify-center text-sm font-semibold " +
        "gap-2 transition-all active:scale-[0.99]"
      }
    >
      <Plus className="size-4" />
      <span>Thêm món nhúng hoặc nước lẩu khác</span>
    </button>
  );
}

/** Single-line voucher trigger inside cart showing status and opening picker. */

/** Empty-cart panel prompting the guest to browse the menu. */
export function EmptyCartView({
  onExploreMenu,
}: {
  /** Handler to dismiss cart and return to menu. */
  readonly onExploreMenu: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex min-h-[50vh] flex-col items-center justify-center " +
        "gap-4 px-4 py-12 text-center"
      }
    >
      <div
        className={
          "bg-muted/60 border-border/60 size-24 rounded-full border " +
          "text-muted-foreground/80 flex items-center justify-center shadow-xs"
        }
      >
        <UtensilsCrossed className="size-10" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-foreground text-xl font-bold tracking-tight">
          Giỏ gọi món của bạn đang trống
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Hãy khám phá thực đơn lẩu đậm đà và các món nhúng tươi ngon đặc sắc để
          bắt đầu bữa tiệc tại bàn.
        </p>
      </div>
      <button
        type="button"
        onClick={onExploreMenu}
        className={
          "mt-2 inline-flex items-center gap-2 rounded-xl px-6 py-3 " +
          "bg-primary text-primary-foreground text-sm font-semibold " +
          "hover:bg-primary/90 shadow-md transition-all active:scale-95"
        }
      >
        <span>Khám phá thực đơn ngay</span>
        <ArrowRight className="size-4" />
      </button>
    </div>
  );
}

/** Customer custom preparation note text. */
export function PreparationNoteText({
  note,
}: {
  /** Note message. */
  readonly note: string;
}): React.JSX.Element {
  return (
    <span className="text-xs text-amber-600 italic dark:text-amber-400">
      {" "}
      · Ghi chú: {note}
    </span>
  );
}

/**
 * Large cart item row with dish photo, info, modifier badge, stepper, and
 * subtotal.
 */
export function CartItemCard({
  name,
  modifierName,
  note,
  unitPriceText,
  totalPriceText,
  quantity,
  onDecrease,
  onIncrease,
  onRemove,
  imageUrl,
}: {
  /** Dish title. */
  readonly name: string;
  /** Modifier choice label. */
  readonly modifierName: string;
  /** Optional custom preparation note. */
  readonly note?: string;
  /** Base price text. */
  readonly unitPriceText: string;
  /** Line total price text. */
  readonly totalPriceText: string;
  /** Selected portion count. */
  readonly quantity: number;
  /** Decrement callback. */
  readonly onDecrease: () => void;
  /** Increment callback. */
  readonly onIncrease: () => void;
  /** Remove item callback. */
  readonly onRemove: () => void;
  /** Optional dish food photography image URL. */
  readonly imageUrl?: string;
}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-card rounded-2xl border p-3.5 sm:p-4 " +
        "flex flex-col gap-3 shadow-xs"
      }
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className={
              "size-20 shrink-0 rounded-xl object-cover sm:size-24 " +
              "border-border/60 bg-muted/30 border"
            }
            loading="lazy"
          />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={
                "text-foreground line-clamp-2 text-base leading-snug font-bold"
              }
            >
              {name}
            </h4>
            <button
              type="button"
              onClick={onRemove}
              className={
                "flex size-8 shrink-0 items-center justify-center rounded-lg " +
                "text-muted-foreground hover:text-destructive " +
                "hover:bg-destructive/10 transition-colors"
              }
              aria-label="Xóa món"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                "bg-secondary/80 rounded-md px-2 py-0.5 text-xs " +
                "text-secondary-foreground border-border/50 border font-semibold"
              }
            >
              {modifierName}
            </span>
            <span className="text-muted-foreground text-xs">
              {unitPriceText} / phần
            </span>
          </div>
          {note && note.length > 0 && (
            <p
              className={
                "text-xs text-amber-700 italic dark:text-amber-400 " +
                "rounded-md border bg-amber-500/10 px-2.5 py-1 " +
                "mt-1 line-clamp-2 border-amber-500/20"
              }
            >
              Ghi chú: {note}
            </p>
          )}
        </div>
      </div>

      <div className="border-border/40 flex items-center justify-between border-t pt-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrease}
            className={
              "border-border bg-background size-9 rounded-lg border " +
              "hover:bg-muted flex items-center justify-center font-bold " +
              "transition-all active:scale-95"
            }
            aria-label="Giảm"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[36px] text-center text-base font-bold">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            className={
              "border-border bg-background size-9 rounded-lg border " +
              "hover:bg-muted flex items-center justify-center font-bold " +
              "transition-all active:scale-95"
            }
            aria-label="Tăng"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <span className="text-foreground text-base font-bold sm:text-lg">
          {totalPriceText}
        </span>
      </div>
    </div>
  );
}
