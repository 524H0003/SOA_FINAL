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
        "fixed inset-0 z-50 flex flex-col h-dvh w-full " +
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
        "w-full px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border/80 " +
        "bg-card/95 backdrop-blur-md"
      }
    >
      <div
        className={
          "max-w-4xl mx-auto w-full flex items-center justify-between"
        }
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className={
              "size-9 rounded-xl border border-border/80 bg-background " +
              "flex items-center justify-center text-foreground " +
              "hover:bg-muted active:scale-95 transition-all shadow-xs"
            }
            aria-label="Quay lại thực đơn"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Giỏ gọi món
              </h2>
              {tableNumber ? (
                <span
                  className={
                    "px-2 py-0.5 rounded-md bg-secondary " +
                    "text-secondary-foreground text-xs font-semibold"
                  }
                >
                  Bàn {tableNumber}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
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
              "text-xs text-muted-foreground hover:text-destructive " +
              "hover:underline transition-colors px-2 py-1 font-medium"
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
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-4xl mx-auto w-full flex flex-col gap-6">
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
        "w-full px-4 sm:px-8 py-4 sm:py-5 border-t border-border/80 " +
        "bg-background/95 backdrop-blur-md"
      }
    >
      <div className="max-w-4xl mx-auto w-full">
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={
            "w-full h-14 rounded-2xl bg-primary text-primary-foreground " +
            "font-bold text-base shadow-lg hover:bg-primary/90 " +
            "disabled:opacity-50 disabled:cursor-not-allowed " +
            "active:scale-[0.99] transition-all flex items-center " +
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
        "w-full py-3.5 px-4 rounded-xl border border-border/80 " +
        "bg-secondary/30 text-foreground hover:bg-secondary/60 " +
        "font-semibold text-sm flex items-center justify-center " +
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
        "min-h-[50vh] flex flex-col items-center justify-center " +
        "text-center gap-4 py-12 px-4"
      }
    >
      <div
        className={
          "size-24 rounded-full bg-muted/60 border border-border/60 " +
          "flex items-center justify-center text-muted-foreground/80 shadow-xs"
        }
      >
        <UtensilsCrossed className="size-10" />
      </div>
      <div className="flex flex-col gap-1.5 max-w-md">
        <h3 className="text-xl font-bold text-foreground tracking-tight">
          Giỏ gọi món của bạn đang trống
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Hãy khám phá thực đơn lẩu đậm đà và các món
          nhúng tươi ngon đặc sắc
          để bắt đầu bữa tiệc tại bàn.
        </p>
      </div>
      <button
        type="button"
        onClick={onExploreMenu}
        className={
          "mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-xl " +
          "bg-primary text-primary-foreground font-semibold text-sm " +
          "shadow-md hover:bg-primary/90 active:scale-95 transition-all"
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
    <span className="text-xs text-amber-600 dark:text-amber-400 italic">
      {" "}· Ghi chú: {note}
    </span>
  );
}

/** Large cart item row with dish photo, info, modifier badge, stepper, and subtotal. */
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
        "rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 " +
        "flex flex-col gap-3 shadow-xs"
      }
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className={
              "size-20 sm:size-24 rounded-xl object-cover shrink-0 " +
              "border border-border/60 bg-muted/30"
            }
            loading="lazy"
          />
        ) : null}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={
                "text-base font-bold text-foreground leading-snug line-clamp-2"
              }
            >
              {name}
            </h4>
            <button
              type="button"
              onClick={onRemove}
              className={
                "size-8 rounded-lg flex items-center justify-center shrink-0 " +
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
                "rounded-md bg-secondary/80 px-2 py-0.5 text-xs " +
                "font-semibold text-secondary-foreground border border-border/50"
              }
            >
              {modifierName}
            </span>
            <span className="text-xs text-muted-foreground">
              {unitPriceText} / phần
            </span>
          </div>
          {note && note.length > 0 && (
            <p
              className={
                "text-xs text-amber-700 dark:text-amber-400 italic " +
                "bg-amber-500/10 px-2.5 py-1 rounded-md border " +
                "border-amber-500/20 mt-1 line-clamp-2"
              }
            >
              Ghi chú: {note}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border/40">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrease}
            className={
              "size-9 rounded-lg border border-border bg-background " +
              "flex items-center justify-center font-bold hover:bg-muted " +
              "active:scale-95 transition-all"
            }
            aria-label="Giảm"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-[36px] text-center font-bold text-base">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            className={
              "size-9 rounded-lg border border-border bg-background " +
              "flex items-center justify-center font-bold hover:bg-muted " +
              "active:scale-95 transition-all"
            }
            aria-label="Tăng"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <span className="text-base sm:text-lg font-bold text-foreground">
          {totalPriceText}
        </span>
      </div>
    </div>
  );
}