import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

/**
 * Modern responsive category navigation & submit-to-search toolbar preventing
 * redundant keystroke filtering and ensuring full category visibility.
 */
export function MenuFilterBar({
  categories,
  activeCategory,
  onSelectCategory,
  keyword,
  onKeywordChange,
  stacked = false,
}: {
  /** List of dish categories. */
  readonly categories: readonly string[];
  /** Currently selected category tab. */
  readonly activeCategory: string;
  /** Category select handler. */
  readonly onSelectCategory: (category: string) => void;
  /** Applied search keyword string. */
  readonly keyword: string;
  /** Submitted search keyword handler. */
  readonly onKeywordChange: (text: string) => void;
  /** Places search on its own full-width row above wrapped categories. */
  readonly stacked?: boolean;
}): React.JSX.Element {
  const [draft, setDraft] = useState<string>(keyword);

  useEffect(() => {
    setDraft(keyword);
  }, [keyword]);

  /** Triggers search query strictly on form submit / Enter key press. */
  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    onKeywordChange(draft.trim());
  }

  /** Resets both draft text and active search keyword filter. */
  function handleClearSearch(): void {
    setDraft("");
    onKeywordChange("");
  }

  const searchFormEl = (
    <form
      onSubmit={handleSearchSubmit}
      className={
        "flex shrink-0 items-center gap-2 " +
        (stacked ? "w-full" : "w-full lg:w-[27rem]")
      }
    >
      <div className="min-w-0 flex-1">
        <InputGroup
          className={stacked ? "h-11 rounded-2xl" : "h-11 rounded-2xl sm:h-12"}
        >
          <InputGroupAddon>
            <Search className="text-muted-foreground size-5" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Tìm nước lẩu, thịt nhúng..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="text-sm font-medium sm:text-base"
          />
          {draft.length > 0 || keyword.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Xóa tìm kiếm"
                onClick={handleClearSearch}
              >
                <X className="size-4" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>
      <Button
        type="submit"
        className={
          (stacked ? "h-11 px-4" : "h-11 px-5 sm:h-12") +
          " shrink-0 rounded-2xl font-bold"
        }
      >
        Tìm kiếm
      </Button>
    </form>
  );

  const categoryListEl = (
    <div
      className={
        stacked
          ? "flex flex-wrap items-center gap-2"
          : "flex flex-1 flex-wrap items-center gap-2.5"
      }
    >
      {categories.map((cat) => {
        const isSelected = activeCategory === cat;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={
              (stacked
                ? "h-10 rounded-xl px-4 text-sm"
                : "h-11 rounded-2xl px-5 text-sm sm:h-12 sm:text-base") +
              " font-bold whitespace-nowrap shadow-xs transition-all " +
              (isSelected
                ? "bg-primary text-primary-foreground shadow-sm ring-2 " +
                  "ring-primary/20"
                : "bg-muted/70 text-foreground/80 hover:bg-muted " +
                  "hover:text-foreground border-border/80 border")
            }
          >
            {cat}
          </button>
        );
      })}
    </div>
  );

  if (stacked) {
    return (
      <div className="border-border/60 flex flex-col gap-3.5 border-b pb-4">
        {searchFormEl}
        {categoryListEl}
      </div>
    );
  }

  return (
    <div
      className={
        "flex flex-col items-stretch lg:flex-row lg:items-center " +
        "border-border/60 justify-between gap-4 border-b py-3 pb-5"
      }
    >
      {categoryListEl}
      {searchFormEl}
    </div>
  );
}
