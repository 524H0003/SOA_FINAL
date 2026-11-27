import { Copy, Ticket } from "lucide-react";

/** Interactive promotional voucher card with 1-click copy code action. */
export function VoucherPromoCard({
  code,
  campaignName,
  discountText,
  minOrderText,
  onCopy,
}: {
  /** Voucher coupon code. */
  readonly code: string;
  /** Campaign title. */
  readonly campaignName: string;
  /** Formatted discount value (e.g. Giảm 20%). */
  readonly discountText: string;
  /** Minimum order note. */
  readonly minOrderText: string;
  /** Action handler to copy code with toast feedback. */
  readonly onCopy: () => void;
}): React.JSX.Element {
  const cardCls =
    "relative flex flex-col justify-between overflow-hidden " +
    "rounded-2xl border border-border/80 bg-gradient-to-br " +
    "from-card to-muted/30 p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow";
  const badgeCls =
    "inline-flex items-center gap-1.5 rounded-lg bg-orange-500/10 " +
    "text-orange-600 dark:text-orange-400 font-bold px-2.5 py-1 text-xs sm:text-sm";
  const copyBtnCls =
    "inline-flex items-center gap-1.5 rounded-xl border border-border/80 " +
    "bg-background hover:bg-muted px-3 py-1.5 text-xs sm:text-sm font-semibold " +
    "text-foreground transition-colors active:scale-95 shadow-xs";

  return (
    <div className={cardCls}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className={badgeCls}>
            <Ticket className="size-3.5 sm:size-4" />
            {discountText}
          </span>
          <span className="text-muted-foreground text-xs font-medium sm:text-sm">
            {minOrderText}
          </span>
        </div>
        <strong className="text-foreground pt-1 text-base font-bold sm:text-lg">
          {campaignName}
        </strong>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4">
        <code
          className={
            "bg-muted rounded-lg px-3 py-1.5 text-sm font-extrabold " +
            "text-foreground tracking-wider"
          }
        >
          {code}
        </code>
        <button type="button" onClick={onCopy} className={copyBtnCls}>
          <Copy className="size-3.5" />
          <span>Sao chép mã</span>
        </button>
      </div>
    </div>
  );
}
