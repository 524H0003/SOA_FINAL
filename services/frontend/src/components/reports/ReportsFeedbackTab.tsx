import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TabsContent } from "@/components/ui/tabs";
import { formatDateTimeVn } from "@/src/components/inventory/inventoryHelpers";
import {
  EmptyState,
  InlineRow,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { CustomerReview } from "@/src/types/restaurant";

/** Props for Customer Feedback & Rating report tab. */
export interface ReportsFeedbackTabProps {
  /** Real customer dining reviews for the active branch. */
  readonly reviews: readonly CustomerReview[];
}

const ITEMS_PER_PAGE = 6;

/** Star rating filter option. */
type StarFilter = "ALL" | "5" | "4" | "3" | "2" | "1";

/** Google-Reviews-style Customer Feedback tab with 5..1 star filters. */
export function ReportsFeedbackTab({
  reviews,
}: ReportsFeedbackTabProps): React.JSX.Element {
  const [starFilter, setStarFilter] = useState<StarFilter>("ALL");
  const [page, setPage] = useState<number>(1);

  const filtered = reviews.filter((fb) =>
    starFilter === "ALL" ? true : String(fb.rating) === starFilter,
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * ITEMS_PER_PAGE;
  const paged = filtered.slice(sliceStart, sliceStart + ITEMS_PER_PAGE);

  const filters: readonly {
    /** Filter key. */
    readonly id: StarFilter;
    /** Button label. */
    readonly label: string;
  }[] = [
    { id: "ALL", label: `Tất cả (${reviews.length})` },
    { id: "5", label: "5 sao" },
    { id: "4", label: "4 sao" },
    { id: "3", label: "3 sao" },
    { id: "2", label: "2 sao" },
    { id: "1", label: "1 sao" },
  ];

  return (
    <TabsContent value="feedback">
      <Card>
        <CardHeader>
          <div
            className={
              "flex flex-col sm:flex-row sm:items-center " +
              "justify-between gap-3"
            }
          >
            <Stack gap="xs">
              <CardTitle>
                Đánh giá & Phản hồi từ khách hàng ({filtered.length})
              </CardTitle>
              <CardDescription>
                Tổng hợp nhận xét từ bàn ăn theo từng mức sao.
              </CardDescription>
            </Stack>
            <InlineRow>
              {filters.map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant={starFilter === f.id ? "default" : "outline"}
                  onClick={() => {
                    setStarFilter(f.id);
                    setPage(1);
                  }}
                >
                  {f.label}
                </Button>
              ))}
            </InlineRow>
          </div>
        </CardHeader>

        <CardContent>
          {paged.length === 0 ? (
            <EmptyState
              icon={<Star />}
              title="Chưa có đánh giá nào ở mức sao này"
              description="Chọn Tất cả hoặc mức sao khác để xem phản hồi."
            />
          ) : (
            <Stack gap="lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paged.map((fb) => (
                  <Card key={fb.id} className="py-0 gap-0">
                    <div className="p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <InlineRow>
                          <Badge variant="outline">Bàn {fb.tableNumber}</Badge>
                          <Badge variant="secondary">{fb.topic}</Badge>
                        </InlineRow>
                        <MutedText>{formatDateTimeVn(fb.createdAt)}</MutedText>
                      </div>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            className={
                              idx < fb.rating
                                ? "size-4 fill-amber-400 text-amber-400"
                                : "size-4 text-muted-foreground/30"
                            }
                          />
                        ))}
                      </div>

                      <p className="text-sm text-foreground leading-relaxed">
                        {fb.comment}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>

              {totalPages > 1 ? (
                <div className="flex items-center justify-between pt-1">
                  <MutedText>
                    Trang {safePage} / {totalPages}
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
            </Stack>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
