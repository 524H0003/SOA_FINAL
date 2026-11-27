import {
  ChevronDown,
  ChevronRight,
  Flame,
  Image,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { PurchaseOrderStatus } from "@/src/types/restaurant";

/** Quick demo credential chip button. */
export function AuthDemoChip({
  label,
  roleName,
  onClick,
}: {
  /** Human friendly role label. */
  readonly label: string;
  /** Role acronym or name. */
  readonly roleName: string;
  /** Click callback. */
  readonly onClick: () => void;
}): React.JSX.Element {
  const chipCls =
    "inline-flex items-center gap-1.5 rounded-full border " +
    "border-border bg-muted/60 px-2.5 py-1 text-xs font-semibold " +
    "hover:bg-muted hover:border-foreground/20 transition-colors " +
    "cursor-pointer";
  return (
    <button type="button" onClick={onClick} className={chipCls}>
      <span>{label}</span>
      <span className="text-muted-foreground text-[10px]">({roleName})</span>
    </button>
  );
}

/** Standalone full-screen centered authentication page shell. */
export function AuthScreenShell({
  children,
}: {
  /** Centered content elements. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const outerCls =
    "min-h-screen w-full flex flex-col justify-center items-center " +
    "bg-gradient-to-b from-muted/30 via-background to-muted/20 " +
    "px-4 py-10 sm:px-6 relative";
  return (
    <div className={outerCls}>
      <div className="flex w-full max-w-lg flex-col items-center gap-6">
        {children}
      </div>
    </div>
  );
}

/** Brand logo and title displayed directly above the login card. */
export function AuthBrandHeader(): React.JSX.Element {
  const logoBoxCls =
    "flex size-14 items-center justify-center rounded-3xl " +
    "bg-orange-500/15 text-orange-600 shadow-xs border " +
    "border-orange-500/30";
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className={logoBoxCls}>
        <Flame className="size-8" />
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
          Lẩu À la carte
        </h1>
        <p className="text-muted-foreground text-xs font-medium sm:text-sm">
          Hệ thống Quản lý Vận hành Chuỗi Nhà hàng Tập trung
        </p>
      </div>
    </div>
  );
}

/** Operational staff portal greeting card displaying 8-bit RBAC details. */
export function StaffPersonaBanner({
  name,
  roleLabel,
  bitmaskText,
  description,
  onSwitchCustomer,
}: {
  /** Staff user display name. */
  readonly name: string;
  /** Vietnamese role name. */
  readonly roleLabel: string;
  /** Bitmask string (e.g. 0b00000010 - Bit 1). */
  readonly bitmaskText: string;
  /** Summary of allowed operations. */
  readonly description: string;
  /** Action to view customer portal. */
  readonly onSwitchCustomer: () => void;
}): React.JSX.Element {
  const containerCls =
    "rounded-3xl border border-border/80 bg-gradient-to-r " +
    "from-muted/60 via-card to-muted/40 p-6 sm:p-8 shadow-xs";
  const badgeCls =
    "inline-flex items-center gap-1.5 rounded-full " +
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 " +
    "border border-emerald-500/25 px-2.5 py-0.5 text-xs font-semibold";
  const btnCls =
    "rounded-xl border border-border bg-background " +
    "px-4 py-2.5 text-xs sm:text-sm font-semibold " +
    "hover:bg-muted/70 transition-colors shadow-xs";

  return (
    <div className={containerCls}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className={badgeCls}>
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Đang hoạt động: {roleLabel}
            </span>
            <code className="text-muted-foreground bg-muted rounded px-2 py-0.5 text-xs">
              {bitmaskText}
            </code>
          </div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Cổng Điều hành Vận hành — {name}
          </h2>
          <p className="text-muted-foreground max-w-xl text-sm">
            {description}
          </p>
        </div>

        <div>
          <button type="button" onClick={onSwitchCustomer} className={btnCls}>
            Mở cổng Khách dùng bữa
          </button>
        </div>
      </div>
    </div>
  );
}

/** Horizontal grid layout for one Purchase Order ingredient request row. */
export function PoLineRowGrid({
  children,
}: {
  /**
   * Ingredient select, ordered quantity input, unit cost input, and delete
   * button.
   */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "grid grid-cols-1 gap-3 rounded-2xl border bg-muted/25 p-3.5 " +
    "sm:grid-cols-[1fr_130px_170px_auto] sm:items-end";
  return <div className={cls}>{children}</div>;
}

/** Split 2-column workspace for 1-click BOM dish navigation on the left. */
export function BomSplitLayout({
  children,
}: {
  /** Left BomDishList panel and right Card BOM editor. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[310px_1fr]">
      {children}
    </div>
  );
}

/** Left sidebar container listing all menu dishes for quick BOM inspection. */
export function BomDishList({
  title,
  children,
}: {
  /** Panel heading above dish selector buttons. */
  readonly title: string;
  /** List of BomDishButton rows. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="bg-card rounded-3xl border p-3.5 shadow-xs">
      <p className="text-foreground px-2 pb-2.5 text-sm font-bold">{title}</p>
      <div className="flex max-h-[540px] flex-col gap-1 overflow-y-auto pr-0.5">
        {children}
      </div>
    </div>
  );
}

/** Interactive 1-click dish selector button inside BomDishList. */
export function BomDishButton({
  active,
  name,
  bomCount,
  onClick,
}: {
  /** True when this dish is currently open in the BOM editor. */
  readonly active: boolean;
  /** Full Vietnamese menu dish name. */
  readonly name: string;
  /** Number of BOM ingredient lines currently assigned. */
  readonly bomCount: number;
  /** Selection click callback. */
  readonly onClick: () => void;
}): React.JSX.Element {
  const btnCls =
    "flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 " +
    "text-left text-sm sm:text-base transition-colors cursor-pointer " +
    (active
      ? "bg-primary text-primary-foreground font-bold shadow-xs"
      : "text-foreground hover:bg-muted font-medium");
  const badgeCls =
    "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums " +
    (active
      ? "bg-primary-foreground/20 text-primary-foreground"
      : "bg-muted text-muted-foreground");
  return (
    <button type="button" onClick={onClick} className={btnCls}>
      <span className="leading-snug">{name}</span>
      <span className={badgeCls}>{bomCount} NL</span>
    </button>
  );
}

/** Realtime variance status pill for end-of-day stocktake & PO receipts. */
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
      <span className="text-muted-foreground text-sm font-medium">Khớp</span>
    );
  }
  if (Math.abs(diff) < 0.001) {
    return (
      <span
        className={
          "inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 " +
          "text-xs font-bold text-emerald-700 sm:text-sm dark:text-emerald-300"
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
          "text-xs font-bold text-emerald-700 tabular-nums sm:text-sm " +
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
        "text-xs font-bold text-rose-700 tabular-nums sm:text-sm " +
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
          "text-xs font-bold text-amber-800 sm:text-sm dark:text-amber-300"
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
          "text-xs font-bold text-emerald-700 sm:text-sm dark:text-emerald-300"
        }
      >
        Đã nhập kho
      </span>
    );
  }
  return (
    <span
      className={
        "bg-muted inline-flex items-center rounded-full px-3 py-1 " +
        "text-muted-foreground text-xs font-semibold sm:text-sm"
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
    <span className="text-foreground font-mono text-sm font-bold">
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
      <strong className="text-foreground text-base font-bold">{name}</strong>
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
          <div className="text-muted-foreground flex flex-col items-center gap-2">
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
            <Button type="button" variant="ghost" onClick={() => onChange("")}>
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
              <ChevronRight className="text-muted-foreground size-4" />
            ) : (
              <ChevronDown className="text-muted-foreground size-4" />
            )}
            <span>{title}</span>
          </span>
        </button>
      </td>
    </tr>
  );
}
