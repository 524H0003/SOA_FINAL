import {
  ExternalLink,
  Pencil,
  Plus,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  CenteredCell,
  EmptyState,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  PageContainer,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { SearchField } from "@/src/components/layout/LayoutPrimitives";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import {
  formatDateVn,
  getVoucherHealthLabel,
  type PromotionsController,
} from "./usePromotionsController";

/**
 * Unified promotions management view combining voucher rules and live usage
 * stats.
 */
export function PromotionsTabsView({
  ctrl,
}: {
  /** Promotion tab controller supplying state and handlers. */
  readonly ctrl: PromotionsController;
}): React.JSX.Element {
  const {
    refreshState,
    query,
    setQuery,
    todayYmd,
    discountSumByCode,
    filteredVouchers,
    openVoucherModal,
    handleDeleteVoucher,
  } = ctrl;
  const navigate = useNavigate();

  return (
    <BackofficeLayout
      sectionTitle="Khuyến mãi"
      requiredBit={PERMISSIONS.PROMO_MANAGE}
    >
      <PageContainer>
        <Card>
          <CardHeader>
            <div className="flex w-full flex-wrap items-center justify-between gap-4">
              <CardTitle>Danh sách mã khuyến mãi</CardTitle>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <SearchField
                  placeholder="Tìm mã hoặc tên chương trình..."
                  value={query}
                  onChange={setQuery}
                />
                <Button
                  variant="outline"
                  onClick={() => navigate("/?preview=1")}
                >
                  <ExternalLink />
                  Chỉnh sửa Trang chủ
                </Button>
                <Button onClick={() => openVoucherModal()}>
                  <Plus />
                  Tạo mã khuyến mãi
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredVouchers.length === 0 ? (
              <EmptyState
                icon={<TicketPercent />}
                title="Chưa có mã khuyến mãi"
                description="Tạo mã mới để áp dụng cho thực khách."
              />
            ) : (
              <LargeTableBox>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã ưu đãi</TableHead>
                      <TableHead>Tên chương trình</TableHead>
                      <TableHead>
                        <CenteredCell>Mức giảm</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Đơn tối thiểu</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Đã dùng</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Tổng tiền đã giảm</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Thời gian áp dụng</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Trạng thái</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Thao tác</CenteredCell>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVouchers.map((v) => {
                      const canDelete =
                        v.consumedCount === 0 && v.heldCount === 0;
                      const health = getVoucherHealthLabel(v, todayYmd);
                      const discountSum = discountSumByCode.get(v.code) ?? 0;

                      return (
                        <TableRow key={v.code}>
                          <TableCell>
                            <Stack gap="xs">
                              <Badge>{v.code}</Badge>
                              <Badge variant="outline">
                                {v.isPublic === false
                                  ? "Mã riêng tư"
                                  : "Công khai"}
                              </Badge>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <strong>{v.campaignName}</strong>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <Stack gap="xs">
                                <MetricValue>
                                  {v.discountType === "PERCENT"
                                    ? `${v.discountValue}%`
                                    : formatVnd(v.discountValue)}
                                </MetricValue>
                                {v.discountType === "PERCENT" &&
                                v.maxDiscountAmount ? (
                                  <MutedText>
                                    Tối đa {formatVnd(v.maxDiscountAmount)}
                                  </MutedText>
                                ) : null}
                              </Stack>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <MetricValue>
                                {formatVnd(v.minOrderAmount)}
                              </MetricValue>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <MetricValue>
                                {v.consumedCount} / {v.usageLimit}
                              </MetricValue>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <MetricValue>
                                {formatVnd(discountSum)}
                              </MetricValue>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <span>
                                {v.validFrom
                                  ? formatDateVn(v.validFrom)
                                  : "Không giới hạn"}{" "}
                                → {formatDateVn(v.validUntil)}
                              </span>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <InlineRow>
                                <Switch
                                  checked={v.isActive}
                                  onCheckedChange={() => {
                                    restaurantService.toggleVoucher(v.code);
                                    refreshState();
                                  }}
                                  aria-label={`Bật tắt mã ${v.code}`}
                                />
                                {health.label !== "Đang chạy" &&
                                health.label !== "Tạm dừng" ? (
                                  <Badge variant={health.variant}>
                                    {health.label}
                                  </Badge>
                                ) : null}
                              </InlineRow>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <InlineRow>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openVoucherModal(v)}
                                >
                                  <Pencil />
                                  Sửa
                                </Button>
                                {canDelete ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeleteVoucher(v.code)}
                                  >
                                    <Trash2 />
                                    Xóa
                                  </Button>
                                ) : null}
                              </InlineRow>
                            </CenteredCell>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </LargeTableBox>
            )}
          </CardContent>
        </Card>
      </PageContainer>
    </BackofficeLayout>
  );
}
