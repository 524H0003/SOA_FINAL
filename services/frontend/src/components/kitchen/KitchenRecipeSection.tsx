import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useState } from "react";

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

/** Props for Kitchen SOP & BOM Recipe Lookup view. */
export interface KitchenRecipeSectionProps {
  /** Full menu item catalog including BOM recipes and plating photos. */
  readonly menuItems: readonly MenuItem[];
}

const RECIPES_PER_PAGE = 4;

/** Returns concise Vietnamese station label for recipe cards. */
function getStationText(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng";
    case "COLD_PREP":
      return "Bếp Lạnh";
    case "BAR":
      return "Quầy Bar";
  }
}

/** Returns standardized step-by-step preparation & plating SOP by station. */
function getStationSopSteps(dish: MenuItem): readonly string[] {
  switch (dish.station) {
    case "HOT_POT":
      return [
        "1. Cân đúng định lượng cốt lẩu & gia vị theo bảng BOM.",
        "2. Hòa với nước dùng tiêu chuẩn, đun sôi đều trước khi ra pass.",
        "3. Trang trí bề mặt theo đúng ảnh thành phẩm mẫu.",
      ];
    case "COLD_PREP":
      return [
        "1. Kiểm tra tem Date NVL/BTP trước khi lấy lên thớt.",
        "2. Cân đủ trọng lượng tiêu chuẩn (hoặc nhân hệ số phần).",
        "3. Xếp khay/đĩa và trang trí đúng bố cục ảnh mẫu.",
      ];
    case "BAR":
      return [
        "1. Đong cốt trà/siro theo đúng định lượng chuẩn.",
        "2. Thêm đá định mức, lắc đều và đổ ra ly tiêu chuẩn.",
        "3. Gắn topping & trang trí giống ảnh mẫu trước khi giao.",
      ];
  }
}

/**
 * Kitchen SOP & BOM Recipe workstation:
 * - Full-width search bar + station filter pills without boilerplate text
 * - Recipe cards with plating reference photo, BOM weights, & SOP steps
 * - Clean pagination (1, 2, 3...) inside a stable container frame
 */
export function KitchenRecipeSection({
  menuItems,
}: KitchenRecipeSectionProps): React.JSX.Element {
  const [query, setQuery] = useState<string>("");
  const [stationFilter, setStationFilter] = useState<"ALL" | KitchenStation>(
    "ALL",
  );
  const [page, setPage] = useState<number>(1);

  const cleanQuery = query.trim().toLowerCase();
  const filteredDishes = menuItems.filter((item) => {
    const matchStation =
      stationFilter === "ALL" || item.station === stationFilter;
    const matchQuery =
      cleanQuery.length === 0 || item.name.toLowerCase().includes(cleanQuery);
    return matchStation && matchQuery;
  });

  const totalItems = filteredDishes.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RECIPES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * RECIPES_PER_PAGE;
  const pagedDishes = filteredDishes.slice(
    sliceStart,
    sliceStart + RECIPES_PER_PAGE,
  );

  const stations: readonly {
    /** Station filter key. */
    readonly id: "ALL" | KitchenStation;
    /** Display label. */
    readonly label: string;
  }[] = [
    { id: "ALL", label: "Tất cả trạm" },
    { id: "HOT_POT", label: "Bếp Nóng" },
    { id: "COLD_PREP", label: "Bếp Lạnh" },
    { id: "BAR", label: "Quầy Bar" },
  ];

  return (
    <Card>
      <CardHeader>
        <Stack gap="md">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full">
            <div className="relative flex-1 flex items-center">
              <Search
                className={
                  "size-4 text-muted-foreground absolute left-3.5 " +
                  "pointer-events-none"
                }
              />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Nhập tên món ăn cần xem công thức & cách trình bày..."
                className="h-10 rounded-full pl-9 pr-9 w-full"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  className={
                    "absolute right-3 text-muted-foreground " +
                    "hover:text-foreground cursor-pointer"
                  }
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
            <Button size="lg" variant="secondary" onClick={() => setPage(1)}>
              <Search />
              Tìm kiếm
            </Button>
          </div>

          <InlineRow>
            {stations.map((st) => (
              <Button
                key={st.id}
                size="sm"
                variant={stationFilter === st.id ? "default" : "outline"}
                onClick={() => {
                  setStationFilter(st.id);
                  setPage(1);
                }}
              >
                {st.label}
              </Button>
            ))}
          </InlineRow>
        </Stack>
      </CardHeader>

      <CardContent className="min-h-[520px] flex flex-col justify-between gap-6">
        {pagedDishes.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState
              icon={<BookOpen />}
              title="Không tìm thấy công thức món phù hợp"
              description="Thử chọn trạm khác hoặc đổi từ khóa tìm kiếm."
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <GridLayout cols={2}>
              {pagedDishes.map((dish) => {
                const sopSteps = getStationSopSteps(dish);
                return (
                  <Card key={dish.id} className="overflow-hidden py-0 gap-0">
                    <div
                      className={
                        "flex items-center gap-4 border-b " +
                        "border-border/70 p-4 bg-muted/20"
                      }
                    >
                      {dish.imageUrl ? (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className={
                            "size-20 rounded-xl object-cover shrink-0 " +
                            "border border-border/60"
                          }
                        />
                      ) : (
                        <div
                          className={
                            "size-20 rounded-xl bg-muted flex items-center " +
                            "justify-center shrink-0 text-muted-foreground"
                          }
                        >
                          <UtensilsCrossed className="size-6" />
                        </div>
                      )}
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <strong
                            className={
                              "text-base font-extrabold text-foreground " +
                              "leading-snug"
                            }
                          >
                            {dish.name}
                          </strong>
                          <Badge variant="outline" className="shrink-0">
                            {getStationText(dish.station)}
                          </Badge>
                        </div>
                        <MutedText>{dish.category}</MutedText>
                        {dish.description ? (
                          <span className="text-xs text-muted-foreground line-clamp-2">
                            {dish.description}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-4 flex flex-col gap-3">
                      <Stack gap="xs">
                        <span
                          className={
                            "text-xs font-bold uppercase tracking-wide " +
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
                          "border-t border-border/60 pt-2.5 flex flex-col " +
                          "gap-1"
                        }
                      >
                        <span
                          className={
                            "text-xs font-bold uppercase tracking-wide " +
                            "text-muted-foreground"
                          }
                        >
                          2. Quy trình chế biến & trang trí mẫu
                        </span>
                        {sopSteps.map((step) => (
                          <span
                            key={step}
                            className="text-xs text-foreground/85 leading-relaxed"
                          >
                            {step}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </GridLayout>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between pt-1">
                <MutedText>
                  Trang {safePage} / {totalPages} ({totalItems} món)
                </MutedText>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage(safePage - 1)}
                    aria-label="Trang trước"
                  >
                    <ChevronLeft />
                  </Button>
                  {Array.from(
                    { length: totalPages },
                    (_, idx) => idx + 1,
                  ).map((num) => (
                    <Button
                      key={num}
                      size="sm"
                      variant={num === safePage ? "default" : "outline"}
                      onClick={() => setPage(num)}
                    >
                      {num}
                    </Button>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(safePage + 1)}
                    aria-label="Trang sau"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
