import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabsContent } from "@/components/ui/tabs";
import {
  CenteredCell,
  LargeTableBox,
  MetricValue,
} from "@/components/layout/LayoutPrimitives";
import type { Voucher } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Resolves human-friendly Vietnamese lifecycle status for a voucher. */
export function getVoucherHealthLabel(
  voucher: Voucher,
  todayYmd: string,
): {
  /** Short Vietnamese status label. */
  readonly label: string;
  /** Visual badge variant. */
  readonly variant: "default" | "secondary" | "destructive" | "outline";
} {
  if (!voucher.isActive) {
    return { label: "Đang tắt", variant: "outline" };
  }
  if (voucher.validFrom && todayYmd < voucher.validFrom) {
    return { label: "Chờ mở", variant: "secondary" };
  }
  if (todayYmd > voucher.validUntil) {
    return { label: "Hết hạn", variant: "destructive" };
  }
  if (voucher.heldCount + voucher.consumedCount >= voucher.usageLimit) {
    return { label: "Hết lượt", variant: "destructive" };
  }
  return { label: "Đang chạy", variant: "default" };
}

/** Props for PromotionAnalyticsTab. */
export interface PromotionAnalyticsTabProps {
  /** List of all promotional vouchers. */
  readonly vouchers: readonly Voucher[];
  /** Total discounted VND aggregated by voucher code. */
  readonly discountSumByCode: ReadonlyMap<string, number>;
  /** Current calendar date YYYY-MM-DD. */
  readonly todayYmd: string;
}

/** Campaign effectiveness & redemption analytics tab extracted from PromotionsPage. */
export function PromotionAnalyticsTab({
  vouchers,
  discountSumByCode,
  todayYmd,
}: PromotionAnalyticsTabProps): React.JSX.Element {
  return (
    <TabsContent value="analytics">
      <Card>
        <CardHeader>
          <CardTitle>Báo cáo Hiệu quả Chiến dịch</CardTitle>
          <CardDescription>
            Theo dõi tỷ lệ sử dụng, lượt còn lại và ngân sách thực tế đã giảm
            trên hóa đơn khách hàng.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã Voucher</TableHead>
                  <TableHead>Tên chiến dịch</TableHead>
                  <TableHead>
                    <CenteredCell>Đã dùng / Phát hành</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Còn lại</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Tổng tiền đã giảm</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Trạng thái</CenteredCell>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vouchers.map((v) => {
                  const remaining = Math.max(
                    0,
                    v.usageLimit - v.heldCount - v.consumedCount,
                  );
                  const discountTotal = discountSumByCode.get(v.code) ?? 0;
                  const health = getVoucherHealthLabel(v, todayYmd);
                  return (
                    <TableRow key={v.code}>
                      <TableCell>
                        <Badge variant="outline">{v.code}</Badge>
                      </TableCell>
                      <TableCell>
                        <strong>{v.campaignName}</strong>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <MetricValue>
                            {v.consumedCount} / {v.usageLimit} lượt
                          </MetricValue>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <Badge variant="secondary">{remaining} lượt</Badge>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <MetricValue>{formatVnd(discountTotal)}</MetricValue>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <Badge variant={health.variant}>{health.label}</Badge>
                        </CenteredCell>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </LargeTableBox>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
