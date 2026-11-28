import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

export { DatePickerField } from "./DatePickerField";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

/** Props for centered responsive page content wrapper. */
export interface PageContainerProps {
  /** Page section content. */
  readonly children: React.ReactNode;
  /** Optional width constraint mode. */
  readonly size?: "narrow" | "medium" | "wide" | "full" | "spacious";
}

/** Provides full-width responsive padding across mobile, tablet, and PC. */
export function PageContainer({
  children,
  size = "wide",
}: PageContainerProps): React.JSX.Element {
  let widthClass = "w-full px-4 py-6 sm:px-6 lg:px-8 xl:px-10";
  if (size === "narrow") {
    widthClass = "mx-auto w-full max-w-2xl px-4 py-8 sm:px-6";
  } else if (size === "medium") {
    widthClass = "mx-auto w-full max-w-4xl px-4 py-6 sm:px-6";
  } else if (size === "spacious") {
    widthClass = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8";
  } else if (size === "full") {
    widthClass = "w-full px-4 py-6 sm:px-6 lg:px-8";
  }
  return <div className={widthClass}>{children}</div>;
}

/** Props for vertical flexbox stack container. */
export interface StackProps {
  /** Stacked child elements. */
  readonly children: React.ReactNode;
  /** Spacing scale between children. */
  readonly gap?: "xs" | "sm" | "md" | "lg";
  /** Additional CSS classes. */
  readonly className?: string;
}

/** Arranges children vertically with consistent Tailwind spacing. */
export function Stack({ children, gap = "md", className }: StackProps): React.JSX.Element {
  let cls = "flex flex-col gap-4";
  if (gap === "xs") {
    cls = "flex flex-col gap-1.5";
  } else if (gap === "sm") {
    cls = "flex flex-col gap-2.5";
  } else if (gap === "lg") {
    cls = "flex flex-col gap-6";
  }
  if (className) {
    cls = `${cls} ${className}`;
  }
  return <div className={cls}>{children}</div>;
}

/** Props for horizontal flex row primitive. */
export interface InlineRowProps {
  /** Horizontally aligned child elements. */
  readonly children: React.ReactNode;
  /** Horizontal alignment mode. */
  readonly justify?: "start" | "between" | "end";
  /** Spacing gap between items. */
  readonly gap?: "xs" | "sm" | "md";
  /** Allow wrapping on narrow mobile screens. */
  readonly wrap?: boolean;
}

/** Arranges children on a single or wrapping horizontal baseline. */
export function InlineRow({
  children,
  justify = "start",
  gap = "sm",
  wrap = true,
}: InlineRowProps): React.JSX.Element {
  const justifyCls =
    justify === "between"
      ? "justify-between w-full"
      : justify === "end"
        ? "justify-end w-full"
        : "justify-start";
  const gapCls = gap === "xs" ? "gap-1.5" : gap === "md" ? "gap-4" : "gap-2.5";
  const wrapCls = wrap ? "flex-wrap" : "flex-nowrap";
  return (
    <div className={`flex items-center ${justifyCls} ${gapCls} ${wrapCls}`}>
      {children}
    </div>
  );
}

/** Props for responsive multi-column grid container. */
export interface GridLayoutProps {
  /** Grid item elements. */
  readonly children: React.ReactNode;
  /** Desktop column count. */
  readonly cols?: 2 | 3 | 4;
}

/** Responsive grid scaling cleanly from mobile 1-col up to desktop cols. */
export function GridLayout({
  children,
  cols = 3,
}: GridLayoutProps): React.JSX.Element {
  let gridCls = "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3";
  if (cols === 2) {
    gridCls = "grid grid-cols-1 gap-5 lg:grid-cols-2";
  } else if (cols === 4) {
    gridCls = "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4";
  }
  return <div className={gridCls}>{children}</div>;
}

/** Props for responsive 2-column split workspace (e.g. Cashier POS). */
export interface SplitPaneProps {
  /** Primary left column content and right sticky side panel. */
  readonly children: React.ReactNode;
}

/** Responsive 12-column workspace split collapsing cleanly on mobile/tablet. */
export function SplitPane({ children }: SplitPaneProps): React.JSX.Element {
  const cls = "grid grid-cols-1 gap-6 xl:grid-cols-12";
  return <div className={cls}>{children}</div>;
}

/** Primary left 7-column area inside SplitPane. */
export function SplitPaneMain({
  children,
}: {
  /** Main left column children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="xl:col-span-7">{children}</div>;
}

/** Secondary right 5-column panel inside SplitPane. */
export function SplitPaneSide({
  children,
}: {
  /** Right side panel children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="xl:col-span-5">{children}</div>;
}

/** Padded subtle monochrome bordered container box. */
export function SurfaceBox({
  children,
}: {
  /** Inner surface box content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="bg-muted/30 rounded-2xl border p-3.5">{children}</div>;
}

/** Horizontally scrollable wrapper preventing tab bars from overflowing mobile. */
export function ScrollRow({
  children,
}: {
  /** Horizontally arranged children such as tab lists. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <div className="max-w-full overflow-x-auto pb-1">{children}</div>;
}

/** Semantic page title heading block without raw classes in pages. */
export function PageHeading({
  title,
  description,
  actions,
}: {
  /** Main page title text. */
  readonly title: string;
  /** Subtitle context line. */
  readonly description: string;
  /** Optional right-aligned header controls. */
  readonly actions?: React.ReactNode;
}): React.JSX.Element {
  const rowCls =
    "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
  const actCls = "flex flex-wrap items-center gap-2";
  const titleCls = "text-3xl font-bold tracking-tight sm:text-4xl";
  const descCls = "text-base text-muted-foreground sm:text-lg";
  return (
    <div className={rowCls}>
      <div className="flex flex-col gap-1.5">
        <h1 className={titleCls}>{title}</h1>
        <p className={descCls}>{description}</p>
      </div>
      {actions ? <div className={actCls}>{actions}</div> : null}
    </div>
  );
}

/** Props accepted by inline SearchField input group primitive. */
export interface SearchFieldProps {
  /** Current search query text. */
  readonly value: string;
  /** Handler invoked when search text changes. */
  readonly onChange: (nextValue: string) => void;
  /** Placeholder text displayed when empty. */
  readonly placeholder: string;
}

/** Responsive submit-to-search input with inline clear and Search CTA. */
export function SearchField({
  value,
  onChange,
  placeholder,
}: SearchFieldProps): React.JSX.Element {
  const [draft, setDraft] = useState<string>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  /** Commits typed keyword only when user submits search form. */
  function handleSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    onChange(draft.trim());
  }

  /** Clears input buffer and resets applied search filter immediately. */
  function handleClear(): void {
    setDraft("");
    onChange("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 sm:w-auto"
    >
      <div className="w-full sm:w-64">
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          {draft.length > 0 || value.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Xóa từ khóa"
                onClick={handleClear}
              >
                <X className="size-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Tìm kiếm
      </Button>
    </form>
  );
}

/** Semantic muted helper text paragraph sized clearly for all ages. */
export function MutedText({
  children,
}: {
  /** Secondary muted text content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <p className="text-muted-foreground text-base">{children}</p>;
}

/** Semantic strong tabular number display for prices and counts. */
export function MetricValue({
  children,
}: {
  /** Numeric or monetary text to emphasize. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return <span className="text-lg font-bold tabular-nums">{children}</span>;
}

/** Bento KPI tile card used on backoffice dashboard. */
export function KpiTile({
  label,
  value,
  hint,
  action,
  size = "default",
}: {
  /** KPI label title. */
  readonly label: string;
  /** Primary metric formatted string. */
  readonly value: string;
  /** Secondary contextual note. */
  readonly hint: string;
  /** Optional navigation action element. */
  readonly action?: React.ReactNode;
  /** Optional spacious sizing for 2x2 large dashboard layout. */
  readonly size?: "default" | "lg";
}): React.JSX.Element {
  const isLarge = size === "lg";
  const valCls = isLarge
    ? "text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums " +
      "text-foreground"
    : "text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums " +
      "text-foreground";
  const cardCls = isLarge
    ? "border border-border/70 shadow-xs transition-shadow hover:shadow-sm " +
      "min-h-44 flex flex-col justify-between"
    : "border border-border/70 shadow-xs transition-shadow hover:shadow-sm";
  const descCls = isLarge
    ? "text-xs sm:text-sm font-bold uppercase tracking-wider " +
      "text-muted-foreground"
    : "text-xs font-semibold uppercase tracking-wider text-muted-foreground";
  const hintCls = isLarge
    ? "text-sm text-muted-foreground"
    : "text-xs text-muted-foreground";

  return (
    <Card className={cardCls}>
      <CardHeader className={isLarge ? "gap-2 pb-3" : "pb-2"}>
        <CardDescription className={descCls}>{label}</CardDescription>
        <p className={valCls}>{value}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <span className={hintCls}>{hint}</span>
          {action}
        </div>
      </CardContent>
    </Card>
  );
}

/** Modal with centered heading and scrollable form body. */
export function CenteredFormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  /** Controls modal visibility. */
  readonly open: boolean;
  /** Open state change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Bold Vietnamese modal heading. */
  readonly title: string;
  /** Optional guidance caption below heading. */
  readonly description?: string;
  /** Scrollable form field layout inside modal body. */
  readonly children: React.ReactNode;
  /** Footer confirmation & cancel controls. */
  readonly footer: React.ReactNode;
  /** Width preset: md for standard forms, lg for multi-line procurement/receipt. */
  readonly size?: "md" | "lg";
}): React.JSX.Element {
  const widthCls =
    size === "lg"
      ? "sm:max-w-4xl p-6 sm:p-8 gap-5"
      : "sm:max-w-xl p-6 sm:p-7 gap-5";
  const bodyCls =
    "max-h-[68vh] overflow-y-auto pr-1 [&_input]:h-11 [&_input]:text-base " +
    "[&_label]:text-sm [&_label]:font-semibold";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={widthCls}>
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-extrabold sm:text-2xl">
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="text-sm sm:text-base">
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <div className={bodyCls}>{children}</div>
        <DialogFooter className="gap-2.5 pt-2">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Centered tabular table cell wrapper for numeric columns and headers. */
export function CenteredCell({
  children,
}: {
  /** Numeric text, input, or badge centered inside table column. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "flex w-full items-center justify-center gap-1.5 text-center tabular-nums";
  return <div className={cls}>{children}</div>;
}

/** Compact fixed-width numeric input wrapper preventing stretched table inputs. */
export function CompactNumberField({
  children,
}: {
  /** Number Input component rendered inside compact box. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "mx-auto w-28 [&_input]:h-10 [&_input]:text-center [&_input]:text-base " +
    "[&_input]:font-semibold [&_input]:tabular-nums";
  return <div className={cls}>{children}</div>;
}

/** Full-width Select trigger wrapper preventing clipped dropdown labels. */
export function FullWidthSelectBox({
  children,
}: {
  /** Select root wrapping trigger and content. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "w-full [&_[data-slot=select-trigger]]:w-full " +
    "[&_[data-slot=select-trigger]]:h-11 " +
    "[&_[data-slot=select-trigger]]:text-base";
  return <div className={cls}>{children}</div>;
}

/**
 * Enlarged readable tab strip & card header styling wrapper for backoffice
 * tabs.
 */
export function LargeTabsBox({
  children,
}: {
  /** Tabs container with TabsList and TabsContent children. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "[&_[data-slot=tabs-list]]:h-12 [&_[data-slot=tabs-list]]:p-1.5 " +
    "[&_[data-slot=tabs-trigger]]:h-9 [&_[data-slot=tabs-trigger]]:px-4 " +
    "[&_[data-slot=tabs-trigger]]:text-sm " +
    "sm:[&_[data-slot=tabs-trigger]]:text-base " +
    "[&_[data-slot=tabs-trigger]]:font-semibold " +
    "[&_[data-slot=card-title]]:text-lg sm:[&_[data-slot=card-title]]:text-xl " +
    "[&_[data-slot=card-title]]:font-bold " +
    "[&_[data-slot=card-description]]:text-sm " +
    "sm:[&_[data-slot=card-description]]:text-base";
  return <div className={cls}>{children}</div>;
}

/** Enlarged table typography & spacing wrapper for backoffice data tables. */
export function LargeTableBox({
  children,
}: {
  /** Data Table element rendered with clear typography. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const cls =
    "[&_thead_tr]:bg-muted/40 [&_th]:h-14 [&_th]:text-sm " +
    "sm:[&_th]:text-base [&_th]:font-extrabold [&_th]:text-foreground " +
    "[&_td]:py-3.5 [&_td]:text-base";
  return <div className={cls}>{children}</div>;
}

/** Responsive two-column grid for clean modal form pairs. */
export function FormTwoColGrid({
  children,
}: {
  /** Paired form fields arranged in two columns on desktop. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  );
}

/** Inline red validation error caption displayed beneath invalid form fields. */
export function FormFieldError({
  message,
}: {
  /** Validation error message; renders nothing when undefined or empty. */
  readonly message?: string;
}): React.JSX.Element | null {
  if (!message || message.trim().length === 0) {
    return null;
  }
  return (
    <p className="text-destructive text-xs font-medium sm:text-sm">{message}</p>
  );
}
