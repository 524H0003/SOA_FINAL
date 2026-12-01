import {
  Search,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";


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
}

/** Arranges children vertically with consistent Tailwind spacing. */
export function Stack({ children, gap = "md" }: StackProps): React.JSX.Element {
  let cls = "flex flex-col gap-4";
  if (gap === "xs") {
    cls = "flex flex-col gap-1.5";
  } else if (gap === "sm") {
    cls = "flex flex-col gap-2.5";
  } else if (gap === "lg") {
    cls = "flex flex-col gap-6";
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
  const gapCls =
    gap === "xs" ? "gap-1.5" : gap === "md" ? "gap-4" : "gap-2.5";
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
  return (
    <div className="rounded-2xl border bg-muted/30 p-3.5">{children}</div>
  );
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
  /** Expands input to fill available horizontal space. */
  readonly fullWidth?: boolean;
}

/** Responsive submit-to-search input with inline clear and Search CTA. */
export function SearchField({
  value,
  onChange,
  placeholder,
  fullWidth = false,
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
      className={
        fullWidth
          ? "flex items-center gap-2 w-full"
          : "flex items-center gap-2 w-full sm:w-auto"
      }
    >
      <div className={fullWidth ? "flex-1 min-w-0" : "w-full sm:w-96"}>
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
      <Button type="submit" size="sm">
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
  return <p className="text-base text-muted-foreground">{children}</p>;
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
      <CardHeader className={isLarge ? "pb-3 gap-2" : "pb-2"}>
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

/** Centered empty-state card with responsive max-width and prominent callout. */