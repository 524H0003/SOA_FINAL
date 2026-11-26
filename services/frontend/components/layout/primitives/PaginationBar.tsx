import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Pagination slot representing either a page number or a collapsed ellipsis. */
type PaginationItem = number | "ELLIPSIS";

/** Props accepted by the shared PaginationBar component. */
export interface PaginationBarProps {
  /** Active 1-based page number. */
  readonly currentPage: number;
  /** Total available pages (>= 1). */
  readonly totalPages: number;
  /** Callback invoked when the user selects another page. */
  readonly onPageChange: (page: number) => void;
}

/**
 * Builds a compact page sequence with ellipsis for large page counts
 * (e.g. `< 1 2 3 ... 100000 >` or `< 1 ... 4 5 6 ... 100000 >`).
 */
function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): readonly PaginationItem[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, "ELLIPSIS", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, "ELLIPSIS", totalPages - 2, totalPages - 1, totalPages];
  }
  return [
    1,
    "ELLIPSIS",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ELLIPSIS",
    totalPages,
  ];
}

/**
 * Shared right-aligned pagination bar with `<`, ellipsis-collapsed page
 * numbers, and `>` controls consistent across tables and grids.
 */
export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationBarProps): React.JSX.Element | null {
  if (totalPages <= 1) {
    return null;
  }

  const items = buildPaginationItems(currentPage, totalPages);

  return (
    <div className="flex items-center justify-end gap-1.5 pt-1">
      <Button
        size="sm"
        variant="outline"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Trang trước"
      >
        <ChevronLeft />
      </Button>

      {items.map((item, idx) =>
        item === "ELLIPSIS" ? (
          <span
            key={`ellipsis-${idx}`}
            className="px-1.5 text-sm text-muted-foreground select-none"
          >
            ...
          </span>
        ) : (
          <Button
            key={item}
            size="sm"
            variant={item === currentPage ? "default" : "outline"}
            onClick={() => onPageChange(item)}
          >
            {item}
          </Button>
        ),
      )}

      <Button
        size="sm"
        variant="outline"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Trang sau"
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
