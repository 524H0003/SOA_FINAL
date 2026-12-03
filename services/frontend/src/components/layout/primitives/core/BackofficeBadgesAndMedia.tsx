import {
  ChevronDown,
  ChevronRight,
  Image,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";






import type {
  PurchaseOrderStatus,
} from "@/src/types/restaurant";


/** Badge showing the stocktake count variance for one ingredient. */
export function StockVarianceBadge({
  hasInput,
  diff,
  unit,
}: {
  /** Whether the manager has typed a custom count value. */
  readonly hasInput: boolean;
  /** Actual counted minus expected theoretical quantity. */
  readonly diff: number;
  /** Measurement unit e.g. kg, lít. */
  readonly unit: string;
}): React.JSX.Element {
  if (!hasInput) {
    return (
      <span className="text-sm font-medium text-muted-foreground">Khớp</span>
    );
  }
  if (Math.abs(diff) < 0.001) {
    return (
      <span
        className={
          "inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 " +
          "text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300"
        }
      >
        Khớp 100%
      </span>
    );
  }
  if (diff > 0) {
    return (
      <span
        className={
          "inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 " +
          "text-xs sm:text-sm font-bold tabular-nums text-emerald-700 " +
          "dark:text-emerald-300"
        }
      >
        +{diff} {unit} (DÆ°)
      </span>
    );
  }
  return (
    <span
      className={
        "inline-flex items-center rounded-full bg-rose-500/15 px-3 py-1 " +
        "text-xs sm:text-sm font-bold tabular-nums text-rose-700 " +
        "dark:text-rose-300"
      }
    >
      {diff} {unit} (Hao)
    </span>
  );
}

/** Crisp semantic badge rendering PurchaseOrder lifecycle status. */
export function PoStatusBadge({
  status,
}: {
  /** Purchase order procurement state. */
  readonly status: PurchaseOrderStatus;
}): React.JSX.Element {
  if (status === "PENDING") {
    return (
      <span
        className={
          "inline-flex items-center rounded-full bg-amber-500/15 px-3 py-1 " +
          "text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300"
        }
      >
        Chờ giao hàng
      </span>
    );
  }
  if (status === "RECEIVED") {
    return (
      <span
        className={
          "inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 " +
          "text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300"
        }
      >
        Đã nhập kho
      </span>
    );
  }
  return (
    <span
      className={
        "inline-flex items-center rounded-full bg-muted px-3 py-1 " +
        "text-xs sm:text-sm font-semibold text-muted-foreground"
      }
    >
      Đã hủy
    </span>
  );
}

/** Subtle muted monospace reference tag for secondary PO/Audit metadata. */
export function RefCodeText({
  children,
}: {
  /** Short reference code such as PO-2026-001. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <span className="font-mono text-sm font-bold text-foreground">
      {children}
    </span>
  );
}

/** Menu table dish cell pairing food photography thumbnail with bold name. */
export function DishThumbnailCell({
  imageUrl,
  name,
}: {
  /** Optional dish photo URL or uploaded image data URI. */
  readonly imageUrl?: string;
  /** Dish display title. */
  readonly name: string;
}): React.JSX.Element {
  const fallbackCls =
    "flex size-12 shrink-0 items-center justify-center rounded-xl " +
    "border bg-muted text-muted-foreground";
  return (
    <div className="flex items-center gap-3.5">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className="size-12 shrink-0 rounded-xl border object-cover"
        />
      ) : (
        <div className={fallbackCls}>
          <UtensilsCrossed className="size-5" />
        </div>
      )}
      <strong className="text-base font-bold text-foreground">{name}</strong>
    </div>
  );
}

/** Dish photo picker supporting local file upload, URL paste, and live preview. */
export function DishImagePickerBox({
  imageUrl,
  onChange,
}: {
  /** Current dish photo URL or uploaded base64 data URI. */
  readonly imageUrl: string;
  /** Callback invoked when photo URL changes via upload, input, or clear. */
  readonly onChange: (nextUrl: string) => void;
}): React.JSX.Element {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /** Converts a chosen local image file into a persistent data URI. */
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.item(0);
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const wrapCls =
    "flex flex-col gap-4 rounded-2xl border bg-muted/25 p-4 sm:flex-row " +
    "sm:items-center";
  const previewBoxCls =
    "relative flex h-44 w-full shrink-0 items-center justify-center " +
    "overflow-hidden rounded-2xl border bg-muted/50 sm:w-52";

  return (
    <div className={wrapCls}>
      <div className={previewBoxCls}>
        {imageUrl.trim().length > 0 ? (
          <img
            src={imageUrl}
            alt="Xem trước ảnh món"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Image className="size-8 opacity-60" />
            <span className="text-xs font-medium">Chưa có ảnh món</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload />
            Tải ảnh từ máy
          </Button>
          {imageUrl.trim().length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => onChange("")}
            >
              <X />
              Xóa ảnh
            </Button>
          ) : null}
        </div>
        <Input
          placeholder="Hoặc dán đường dẫn ảnh món ăn..."
          value={imageUrl}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

/** Collapsible group header row spanning a unified grouped stocktake table. */
export function StocktakeGroupRow({
  title,
  colSpan,
  collapsed,
  onToggle,
}: {
  /** Bold food group heading e.g. Thịt & Viên thả lẩu. */
  readonly title: string;
  /** Number of table columns spanned by this full-width group divider. */
  readonly colSpan: number;
  /** True when the group rows beneath this divider are collapsed. */
  readonly collapsed: boolean;
  /** Callback toggling group visibility. */
  readonly onToggle: () => void;
}): React.JSX.Element {
  const rowCls =
    "border-y bg-muted/50 hover:bg-muted/75 transition-colors select-none";
  const btnCls =
    "flex w-full cursor-pointer items-center gap-2 py-0.5 text-left";
  const titleCls =
    "flex items-center gap-2 text-base font-extrabold text-foreground";
  return (
    <tr className={rowCls}>
      <td colSpan={colSpan} className="px-4! py-2.5!">
        <button type="button" onClick={onToggle} className={btnCls}>
          <span className={titleCls}>
            {collapsed ? (
              <ChevronRight className="size-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-4 text-muted-foreground" />
            )}
            <span>{title}</span>
          </span>
        </button>
      </td>
    </tr>
  );
}