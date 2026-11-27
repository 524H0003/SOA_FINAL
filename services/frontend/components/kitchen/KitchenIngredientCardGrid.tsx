import { Check } from "lucide-react";

const ITEMS_PER_PAGE = 7;

/** Active branch raw ingredient data. */
interface BranchIngredient {
  /** Unique identifier. */
  readonly id: string;
  /** Display name of the ingredient. */
  readonly name: string;
  /** Optional shelf life in hours after opening. */
  readonly openedShelfLifeHours?: number;
  /** Optional primary expiry date (ISO string). */
  readonly primaryExpiryDate?: string;
}

/** Standardized semi-finished prep template data. */
interface PrepTemplate {
  /** Unique identifier. */
  readonly id: string;
  /** Display name of the prep template. */
  readonly name: string;
  /** Optional source ingredient name. */
  readonly sourceIngredientName?: string;
  /** Optional shelf life in hours after preparation. */
  readonly prepShelfLifeHours?: number;
  /** Optional source ingredient ID. */
  readonly sourceIngredientId?: string;
}

/** Thermal label layout & content settings governed by Admin/HTTT. */
interface LabelTemplateConfig {
  /** Header title for the label. */
  readonly headerTitle: string;
  /** Whether to show type badge. */
  readonly showTypeBadge: boolean;
  /** Whether to show started at timestamp. */
  readonly showStartedAt: boolean;
  /** Whether to show created by user. */
  readonly showCreatedBy: boolean;
  /** Storage note text. */
  readonly storageNote: string;
}

/** Currently open detail target. */
interface DetailTarget {
  /** Kind of item: RAW for ingredients, PREP for prep templates. */
  readonly kind: "RAW" | "PREP";
  /** Unique identifier of the item. */
  readonly id: string;
}

/**
 * Props for KitchenIngredientCardGrid sub-component. Contains all data and
 * callbacks needed to render the ingredient/template card grid.
 */
interface KitchenIngredientCardGridProps {
  /** Active branch raw ingredients list. */
  readonly branchIngredients: readonly BranchIngredient[];
  /** Standardized semi-finished prep templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Thermal label layout & content settings governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Current mode: RAW for ingredients, PREP for prep templates. */
  readonly mode: "RAW" | "PREP";
  /** Currently selected item IDs for batch printing. */
  readonly selectedIds: ReadonlySet<string>;
  /** Submitted search query. */
  readonly searchQuery: string;
  /** Current page number (1-based). */
  readonly currentPage: number;
  /** Callback to change page. */
  readonly onPageChange: (page: number) => void;
  /** Callback when selection toggles. */
  readonly onToggleSelect: (id: string) => void;
  /** Callback when item clicked for detail view. */
  readonly onOpenDetail: (id: string) => void;
  /** Currently open detail target. */
  readonly detailTarget: DetailTarget | null;
  /** Callback to set detail target. */
  readonly setDetailTarget: (target: DetailTarget | null) => void;
}

/** Raw ingredient shape for card row. */
interface RawItem {
  /** Unique identifier. */
  readonly id: string;
  /** Display name of the ingredient. */
  readonly name: string;
  /** Optional shelf life in hours after opening. */
  readonly openedShelfLifeHours?: number;
  /** Optional primary expiry date (ISO string). */
  readonly primaryExpiryDate?: string;
}

/** Prep template shape for card row. */
interface PrepItem {
  /** Unique identifier. */
  readonly id: string;
  /** Display name of the prep template. */
  readonly name: string;
  /** Optional source ingredient name. */
  readonly sourceIngredientName?: string;
  /** Optional shelf life in hours after preparation. */
  readonly prepShelfLifeHours?: number;
  /** Optional source ingredient ID. */
  readonly sourceIngredientId?: string;
}

/**
 * Type guard to check if item is a RawItem.
 *
 * @param item - The item to check
 * @returns True if item is a RawItem
 */
function isRawItem(item: RawItem | PrepItem): item is RawItem {
  return "openedShelfLifeHours" in item;
}

/**
 * Type guard to check if item is a PrepItem.
 *
 * @param item - The item to check
 * @returns True if item is a PrepItem
 */
function isPrepItem(item: RawItem | PrepItem): item is PrepItem {
  return "prepShelfLifeHours" in item;
}

/** Props for IngredientCardRow internal component. */
interface IngredientCardRowProps {
  /** Item to render (ingredient or prep template). */
  readonly item: RawItem | PrepItem;
  /** Whether item is currently selected for printing. */
  readonly isChecked: boolean;
  /** Callback when selection toggles. */
  readonly onToggleSelect: (id: string) => void;
  /** Callback when item clicked for detail view. */
  readonly onOpenDetail: (id: string) => void;
  /** Current mode: RAW for ingredients, PREP for prep templates. */
  readonly mode: "RAW" | "PREP";
}

/**
 * Renders a single ingredient/template card row with selection checkbox.
 *
 * @param props - Component props
 * @returns JSX element for the card row
 */
function IngredientCardRow({
  item,
  isChecked,
  onToggleSelect,
  onOpenDetail,
  mode,
}: IngredientCardRowProps): React.JSX.Element {
  const isRaw = mode === "RAW";
  const ing = isRaw && isRawItem(item) ? item : null;
  const tpl = !isRaw && isPrepItem(item) ? item : null;

  const ingName = ing?.name;
  const tplName = tpl?.name;

  return (
    <div
      key={item.id}
      className={
        "flex items-center justify-between gap-3 px-4 " +
        "py-3.5 transition-colors " +
        (isChecked ? "bg-primary/5" : "bg-card hover:bg-muted/40")
      }
    >
      <button
        type="button"
        onClick={() => onOpenDetail(item.id)}
        className={"flex min-w-0 flex-1 cursor-pointer items-center text-left"}
      >
        <strong
          className={"text-sm font-bold sm:text-base " + "text-foreground"}
        >
          {ingName ?? tplName}
        </strong>
      </button>

      <button
        type="button"
        role="checkbox"
        aria-checked={isChecked}
        aria-label={`Chọn ${ingName ?? tplName}`}
        onClick={() => onToggleSelect(item.id)}
        className={
          "flex size-6 shrink-0 items-center " +
          "justify-center rounded-md border-2 " +
          "cursor-pointer transition-colors " +
          (isChecked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 bg-background")
        }
      >
        {isChecked ? <Check className="size-4 stroke-[3]" /> : null}
      </button>
    </div>
  );
}

/**
 * Sub-component: grid of ingredient/template cards with search and pagination.
 *
 * @param props - Component props
 * @returns JSX element for the card grid
 */
function KitchenIngredientCardGrid({
  branchIngredients,
  prepTemplates,
  labelTemplateConfig,
  mode,
  selectedIds,
  searchQuery,
  currentPage,
  onPageChange,
  onToggleSelect,
  onOpenDetail,
  detailTarget,
  setDetailTarget,
}: KitchenIngredientCardGridProps): React.JSX.Element {
  const activeConfig = labelTemplateConfig ?? {
    headerTitle: "LẨU À LA CARTE",
    showTypeBadge: true,
    showStartedAt: true,
    showCreatedBy: true,
    storageNote: "Bảo quản lạnh 0–4°C · Dùng theo FIFO",
  };

  const cleanQuery = searchQuery.trim().toLowerCase();
  const hasQuery = cleanQuery.length > 0;
  const filteredRaw = hasQuery
    ? branchIngredients.filter((i) => i.name.toLowerCase().includes(cleanQuery))
    : [];
  const filteredPrep = hasQuery
    ? prepTemplates.filter(
        (t) =>
          t.name.toLowerCase().includes(cleanQuery) ||
          (t.sourceIngredientName?.toLowerCase().includes(cleanQuery) ?? false),
      )
    : [];

  const items = mode === "RAW" ? filteredRaw : filteredPrep;
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const sliceStart = (safePage - 1) * ITEMS_PER_PAGE;
  const pagedItems = items.slice(sliceStart, sliceStart + ITEMS_PER_PAGE);

  void activeConfig;
  void onPageChange;
  void detailTarget;
  void setDetailTarget;

  return (
    <div
      className={
        "border-border divide-y rounded-2xl border " +
        "divide-border overflow-hidden"
      }
    >
      {pagedItems.map((item) => (
        <IngredientCardRow
          key={item.id}
          item={item}
          isChecked={selectedIds.has(item.id)}
          onToggleSelect={onToggleSelect}
          onOpenDetail={onOpenDetail}
          mode={mode}
        />
      ))}
    </div>
  );
}

export { KitchenIngredientCardGrid };
