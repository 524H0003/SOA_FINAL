import { Star } from "lucide-react";
import { useState } from "react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
import { formatDateTimeVn } from "@/components/inventory/inventoryHelpers";
import {
  InlineRow,
  MutedText,
  PaginationBar,
  Stack,
} from "@/components/layout/LayoutPrimitives";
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
                Đánh giá &amp; Phản hồi từ khách hàng
                {filtered.length > 0 ? ` (${filtered.length})` : ""}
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
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Star />
                </EmptyMedia>
                <EmptyTitle>Chưa có đánh giá nào ở mức sao này</EmptyTitle>
                <EmptyDescription>
                  Chọn Tất cả hoặc mức sao khác để xem phản hồi.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Stack gap="lg">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {paged.map((fb) => (
                  <Card key={fb.id} className="gap-0 py-0">
                    <div className="flex flex-col gap-3 p-4">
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
                                : "text-muted-foreground/30 size-4"
                            }
                          />
                        ))}
                      </div>

                      <p className="text-foreground text-sm leading-relaxed">
                        {fb.comment}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>

              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </Stack>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
