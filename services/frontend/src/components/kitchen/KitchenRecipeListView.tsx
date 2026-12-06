import {
  BookOpen,
  Pencil,
  Plus,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
  EmptyState,
  GridLayout,
  InlineRow,
  MetricValue,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type { KitchenStation, MenuItem } from "@/src/types/restaurant";

import {
  getStationText,
  resolveEffectiveSopSteps,
} from "./KitchenRecipeHelpers";

/** Props for the searchable, paginated recipe & BOM list panel. */
export interface KitchenRecipeListViewProps {
  /** Whether the current user can edit recipes. */
  readonly isAdmin: boolean;
  /** Query text currently typed in the search box. */
  readonly draftQuery: string;
  /** Query text setter bound to the search input. */
  readonly setDraftQuery: (v: string) => void;
  /** Query text applied by the latest search submit. */
  readonly submittedQuery: string;
  /** Applies the typed query to the filtered list. */
  readonly handleSubmitSearch: () => void;
  /** Clears the typed and applied query. */
  readonly handleClearSearch: () => void;
  /** Opens the recipe editor, optionally for a specific dish. */
  readonly openEditor: (dish?: MenuItem) => void;
  /** Station filter chips rendered above the list. */
  readonly stations: readonly {
    /** Station key or the ALL sentinel. */
    readonly id: "ALL" | KitchenStation;
    /** Vietnamese label shown on the chip. */
    readonly label: string;
  }[];
  /** Currently selected station filter. */
  readonly stationFilter: "ALL" | KitchenStation;
  /** Station filter setter. */
  readonly setStationFilter: (v: "ALL" | KitchenStation) => void;
  /** Dishes on the current page after filtering. */
  readonly pagedDishes: readonly MenuItem[];
}

/** Recipe & BOM list panel with station chips, search and pagination controls. */
export function KitchenRecipeListView({
  isAdmin,
  draftQuery,
  setDraftQuery,
  submittedQuery,
  handleSubmitSearch,
  handleClearSearch,
  openEditor,
  stations,
  stationFilter,
  setStationFilter,
  pagedDishes,
}: KitchenRecipeListViewProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <Stack gap="md">
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex flex-1 items-center">
              <Search
                className={
                  "text-muted-foreground absolute left-3.5 size-4 " +
                  "pointer-events-none"
                }
              />
              <Input
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmitSearch();
                  }
                }}
                placeholder="Nhập tên món ăn cần xem công thức & định mức BOM..."
                className="h-10 w-full rounded-full pr-9 pl-9"
              />
              {draftQuery.length > 0 || submittedQuery.length > 0 ? (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={handleClearSearch}
                  className={
                    "text-muted-foreground absolute right-3 " +
                    "hover:text-foreground cursor-pointer"
                  }
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
            <InlineRow>
              <Button
                size="lg"
                variant="secondary"
                onClick={handleSubmitSearch}
              >
                <Search />
                Tìm kiếm
              </Button>
              {isAdmin ? (
                <Button size="lg" onClick={() => openEditor()}>
                  <Plus />
                  Tạo công thức
                </Button>
              ) : null}
            </InlineRow>
          </div>

          <InlineRow>
            {stations.map((st) => (
              <Button
                key={st.id}
                size="sm"
                variant={stationFilter === st.id ? "default" : "outline"}
                onClick={() => setStationFilter(st.id)}
              >
                {st.label}
              </Button>
            ))}
          </InlineRow>
        </Stack>
      </CardHeader>

      <CardContent className="flex min-h-[520px] flex-col justify-between gap-6">
        {pagedDishes.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={<BookOpen />}
              title="Không tìm thấy công thức món phù hợp"
              description="Thử chọn trạm khác hoặc đổi từ khóa tìm kiếm."
            />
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
                                onClick={() => openEditor(dish)}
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
          </div>
        )}
      </CardContent>
    </Card>
  );
}
