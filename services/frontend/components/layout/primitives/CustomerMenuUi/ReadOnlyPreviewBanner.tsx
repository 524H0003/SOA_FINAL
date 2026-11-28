import { Eye, EyeOff } from "lucide-react";

/** Props accepted by ReadOnlyPreviewBanner. */
export interface ReadOnlyPreviewBannerProps {
  /** Current read-only state (defaults to true for customer preview mode). */
  readonly isReadOnly?: boolean;
  /** Optional toggle edit mode callback for staff preview surfaces. */
  readonly onToggleEdit?: () => void;
  /** Optional banner title. */
  readonly title?: string;
  /** Optional banner description. */
  readonly description?: string;
}

/** Read-only preview banner for menu browsing or staff edit-mode toggle. */
export function ReadOnlyPreviewBanner({
  isReadOnly = true,
  onToggleEdit,
  title = "Chế độ xem trước thực đơn",
  description = "Hãy quét mã QR trên bàn do nhân viên mở để bắt đầu gọi món trực tiếp.",
}: ReadOnlyPreviewBannerProps = {}): React.JSX.Element {
  return (
    <div
      className={
        "border-border/80 bg-background/80 rounded-2xl border p-4 sm:p-6 " +
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      }
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <div
          className={
            "flex size-12 items-center justify-center rounded-xl " +
            "bg-primary/10 text-primary shrink-0"
          }
          aria-hidden="true"
        >
          {isReadOnly ? (
            <EyeOff className="size-5" />
          ) : (
            <Eye className="size-5" />
          )}
        </div>
        <div>
          <h3 className="text-foreground font-semibold sm:text-lg">{title}</h3>
          <p className="text-muted-foreground text-sm sm:text-base">
            {description}
          </p>
        </div>
      </div>

      {onToggleEdit ? (
        <button
          type="button"
          onClick={onToggleEdit}
          className={
            "border-primary flex h-10 items-center gap-2 rounded-xl border px-4 " +
            "bg-primary text-primary-foreground text-sm font-semibold " +
            "hover:bg-primary/90 transition-all"
          }
        >
          {isReadOnly ? (
            <>
              <Eye className="size-4" aria-hidden="true" />
              Bật chỉnh sửa
            </>
          ) : (
            <>
              <EyeOff className="size-4" aria-hidden="true" />
              Tắt chỉnh sửa
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}
