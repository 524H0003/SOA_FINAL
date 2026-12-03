import { MessageSquareQuote, Star } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InlineRow,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { formatDateTimeVn } from "@/src/components/inventory/inventoryHelpers";
import type { CustomerReview } from "@/src/types/restaurant";

/** Props for the live customer feedback summary on the dashboard. */
export interface DashboardFeedbackSectionProps {
  /** Real customer reviews for the active branch. */
  readonly reviews: readonly CustomerReview[];
}

/** Displays recent branch reviews and derives its rating from live records. */
export function DashboardFeedbackSection({
  reviews,
}: DashboardFeedbackSectionProps): React.JSX.Element {
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;
  const latestReviews = [...reviews]
    .sort(
      (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
    )
    .slice(0, 3);

  return (
    <Card>
      <CardHeader>
        <InlineRow justify="between">
          <CardTitle>
            <InlineRow>
              <MessageSquareQuote className="size-5" />
              <span>Phản hồi khách hàng</span>
            </InlineRow>
          </CardTitle>
          <Badge variant="secondary">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {averageRating === null
              ? "Chưa có đánh giá"
              : `${averageRating.toFixed(1)} / 5.0`}
          </Badge>
        </InlineRow>
        <CardDescription>
          {reviews.length} đánh giá thực tế tại nhà hàng.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {latestReviews.length === 0 ? (
          <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Star />
              </EmptyMedia>
              <EmptyTitle>Chưa có phản hồi khách hàng</EmptyTitle>
              <EmptyDescription>
                Đánh giá mới sẽ xuất hiện tại đây sau khi được gửi.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Stack gap="sm">
            {latestReviews.map((review) => (
              <div
                key={review.id}
                className="border-border/80 rounded-xl border p-4"
              >
                <Stack gap="xs">
                  <InlineRow justify="between">
                    <InlineRow>
                      <Badge variant="outline">Bàn {review.tableNumber}</Badge>
                      <Badge variant="secondary">{review.topic}</Badge>
                      <span className="text-xs font-bold text-amber-600">
                        {review.rating}★
                      </span>
                    </InlineRow>
                    <MutedText>{formatDateTimeVn(review.createdAt)}</MutedText>
                  </InlineRow>
                  <span className="text-xs font-medium text-foreground">
                    {review.customerName || "Khách tại bàn"}
                    {review.customerPhone ? ` · ${review.customerPhone}` : ""}
                  </span>
                  <span className="text-foreground/90 text-xs leading-relaxed">
                    {review.comment}
                  </span>
                </Stack>
              </div>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
