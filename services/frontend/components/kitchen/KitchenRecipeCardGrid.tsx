import { BookOpen, Pencil, UtensilsCrossed } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  GridLayout,
  InlineRow,
  MetricValue,
  MutedText,
  PaginationBar,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import type { Ingredient, KitchenStation, MenuItem } from "@/src/types/restaurant";

const RECIPES_PER_PAGE = 4;

/** Props for KitchenRecipeCardGrid sub-component. */
interface KitchenRecipeCardGridProps {
  /** List of menu items (dishes) to render as recipe cards. */
  readonly dishes: readonly MenuItem[];
  /** Current station filter for display. */
  readonly stationFilter: "ALL" | KitchenStation;
  /** Callback to change station filter. */
  readonly onStationFilterChange: (filter: "ALL" | KitchenStation) => void;
  /** Callback to clear search. */
  readonly onClearSearch: () => void;
  /** Callback to submit search. */
  readonly onSubmitSearch: () => void;
  /** Available ingredient pool for BOM editing. */
  readonly ingredientPool?: readonly Ingredient[];
  /** Function to resolve effective SOP steps for a dish. */
  readonly resolveEffectiveSopSteps: (dish: MenuItem) => readonly string[];
  /** Function to get Vietnamese station label. */
  readonly getStationText: (station: KitchenStation) => string;
  /** Whether user has admin permissions for edit actions. */
  readonly isAdmin: boolean;
  /** Callback to edit a dish recipe. */
  readonly onEditDish: (dish: MenuItem) => void;
  /** Current page number (1-based). */
  readonly safePage: number;
  /** Total number of pages. */
  readonly totalPages: number;
  /** Callback to change page. */
  readonly setPage: (page: number) => void;
}

/** Sub-component: grid of dish cards with BOM and SOP details. */
function KitchenRecipeCardGrid({
  dishes,
  stationFilter,
  resolveEffectiveSopSteps,
  getStationText,
  isAdmin,
  onEditDish,
  setPage,
  totalPages,
  safePage,
}: KitchenRecipeCardGridProps): React.JSX.Element {
  const filteredDishes = dishes.filter((item) => {
    const matchStation =
      stationFilter === "ALL" || item.station === stationFilter;
    return matchStation;
  });

  const totalItems = filteredDishes.length;
  const totalPagesCount = Math.max(1, Math.ceil(totalItems / RECIPES_PER_PAGE));
  const safePageNum = Math.min(safePage, totalPagesCount);
  const sliceStart = (safePageNum - 1) * RECIPES_PER_PAGE;
  const pagedDishes = filteredDishes.slice(
    sliceStart,
    sliceStart + RECIPES_PER_PAGE,
  );

  return (
    <CardContent className="flex min-h-[520px] flex-col justify-between gap-6">
      {pagedDishes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BookOpen />
              </EmptyMedia>
              <EmptyTitle>Không tìm thấy công thức món phù hợp</EmptyTitle>
              <EmptyDescription>
                Thử chọn trạm khác hoặc đổi từ khóa tìm kiếm.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-6">
          <GridLayout cols={2}>
            {pagedDishes.map((dish) => {
              const sopSteps = resolveEffectiveSopSteps(dish);
              return (
                <Card key={dish.id} className="gap-0 overflow-hidden py-0">
                  <div
                    className={
                      "flex items-center gap-4 border-b " +
                      "border-border/70 bg-muted/20 p-4"
                    }
                  >
                    {dish.imageUrl ? (
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        className={
                          "size-20 shrink-0 rounded-xl object-cover " +
                          "border-border/60 border"
                        }
                      />
                    ) : (
                      <div
                        className={
                          "bg-muted flex size-20 items-center rounded-xl " +
                          "text-muted-foreground shrink-0 justify-center"
                        }
                      >
                        <UtensilsCrossed className="size-6" />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <strong
                          className={
                            "text-foreground text-base font-extrabold " +
                            "leading-snug"
                          }
                        >
                          {dish.name}
                        </strong>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Badge variant="outline">
                            {getStationText(dish.station)}
                          </Badge>
                          {isAdmin ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => onEditDish(dish)}
                            >
                              <Pencil className="size-3.5" />
                              Sửa
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      <MutedText>{dish.category}</MutedText>
                      {dish.description ? (
                        <span className="text-muted-foreground line-clamp-2 text-xs">
                          {dish.description}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 p-4">
                    <Stack gap="xs">
                      <span
                        className={
                          "text-xs font-bold tracking-wide uppercase " +
                          "text-muted-foreground"
                        }
                      >
                        1. Định lượng chuẩn (1 phần)
                      </span>
                      {dish.bom.length === 0 ? (
                        <MutedText>Chưa cấu hình định mức BOM.</MutedText>
                      ) : (
                        dish.bom.map((b) => (
                          <SurfaceBox key={b.ingredientId}>
                            <InlineRow justify="between">
                              <strong className="text-sm">
                                {b.ingredientName}
                              </strong>
                              <MetricValue>
                                {b.baseQuantity} {b.unit}
                              </MetricValue>
                            </InlineRow>
                          </SurfaceBox>
                        ))
                      )}
                      {dish.modifiers.length > 0 ? (
                        <MutedText>
                          Hệ số phần:{" "}
                          {dish.modifiers
                            .map((m) => `${m.name} (${m.quantityFactor}×)`)
                            .join(" · ")}
                        </MutedText>
                      ) : null}
                    </Stack>

                    <div
                      className={
                        "border-border/60 flex flex-col gap-1 border-t pt-2.5"
                      }
                    >
                      <span
                        className={
                          "text-xs font-bold tracking-wide uppercase " +
                          "text-muted-foreground"
                        }
                      >
                        2. Quy trình chế biến & trang trí mẫu
                      </span>
                      {sopSteps.map((step, idx) => (
                        <span
                          key={`${dish.id}-step-${idx + 1}`}
                          className="text-foreground/85 text-xs leading-relaxed"
                        >
                          {idx + 1}. {step}
                        </span>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </GridLayout>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </CardContent>
  );
}

export { KitchenRecipeCardGrid };
