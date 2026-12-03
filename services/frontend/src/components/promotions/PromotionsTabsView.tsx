import { Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  CenteredCell,
  EmptyState,
  InlineRow,
  LargeTableBox,
  LargeTabsBox,
  MetricValue,
  MutedText,
  PageContainer,
  ScrollRow,
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateVn, getVoucherHealthLabel, type PromotionsController } from "./usePromotionsController";

/** Voucher tabs view listing campaigns with health, discount and actions. */
export function PromotionsTabsView({
  ctrl,
}: {
  /** Promotion tab controller supplying state and handlers. */
  readonly ctrl: PromotionsController;
}): React.JSX.Element {
  const {
    state, refreshState, query, setQuery, todayYmd,
    discountSumByCode, filteredVouchers,
    openVoucherModal, handleDeleteVoucher,
  } = ctrl;
  return (
    <BackofficeLayout
      sectionTitle="Khuyến mãi"
      requiredBit={PERMISSIONS.PROMO_MANAGE}
    >
      <PageContainer>
        <Stack gap="lg">
          <LargeTabsBox>
            <Tabs defaultValue="vouchers">
              <ScrollRow>
                <TabsList>
                  <TabsTrigger value="vouchers">
                    Danh sách Chiến dịch & Voucher
                  </TabsTrigger>
                  <TabsTrigger value="analytics">
                    Báo cáo Hiệu quả Chiến dịch
                  </TabsTrigger>
                </TabsList>
              </ScrollRow>

              <TabsContent value="vouchers">
                <Card>
                  <CardHeader>
                    <InlineRow justify="between">
                      <Stack gap="xs">
                        <CardTitle>Chiến dịch đang cấu hình</CardTitle>
                        <CardDescription>
                          Mã Công khai tự hiển thị trên ví ưu đãi của khách và
                          POS; Mã độc quyền chỉ dùng khi khách tự nhập mã.
                        </CardDescription>
                      </Stack>
                      <InlineRow>
                        <SearchField
                          placeholder="Tìm mã hoặc chiến dịch..."
                          value={query}
                          onChange={setQuery}
                        />
                        <Button onClick={() => openVoucherModal()}>
                          <Plus />
                          Tạo chiến dịch / Voucher
                        </Button>
                      </InlineRow>
                    </InlineRow>
                  </CardHeader>
                  <CardContent>
                    {filteredVouchers.length === 0 ? (
                      <EmptyState
                        icon={<TicketPercent />}
                        title="Không tìm thấy chiến dịch phù hợp"
                        description={
                          "Thử xóa từ khóa tìm kiếm hoặc bấm Tạo chiến dịch " +
                          "để phát hành mã mới."
                        }
                      />
                    ) : (
                      <LargeTableBox>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Mã Voucher</TableHead>
                              <TableHead>Chiến dịch & Phạm vi</TableHead>
                              <TableHead>
                                <CenteredCell>Mức giảm</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Đơn tối thiểu</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Thời gian áp dụng</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Kích hoạt</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Thao tác</CenteredCell>
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredVouchers.map((v) => {
                              const branchName = v.branchId
                                ? (state.branches.find(
                                    (b) => b.id === v.branchId,
                                  )?.name ?? v.branchId)
                                : "Toàn chuỗi";
                              const canDelete =
                                v.consumedCount === 0 && v.heldCount === 0;
                              return (
                                <TableRow key={v.code}>
                                  <TableCell>
                                    <Stack gap="xs">
                                      <Badge>{v.code}</Badge>
                                      <Badge variant="outline">
                                        {v.isPublic === false
                                          ? "Mã độc quyền"
                                          : "Công khai"}
                                      </Badge>
                                    </Stack>
                                  </TableCell>
                                  <TableCell>
                                    <Stack gap="xs">
                                      <strong>{v.campaignName}</strong>
                                      <MutedText>{branchName}</MutedText>
                                    </Stack>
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
                                            Tối đa{" "}
                                            {formatVnd(v.maxDiscountAmount)}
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
                                      <Switch
                                        checked={v.isActive}
                                        onCheckedChange={() => {
                                          restaurantService.toggleVoucher(
                                            v.code,
                                          );
                                          refreshState();
                                        }}
                                        aria-label={`Bật tắt mã ${v.code}`}
                                      />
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
                                            onClick={() =>
                                              handleDeleteVoucher(v.code)
                                            }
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
              </TabsContent>

              <TabsContent value="analytics">
                <Card>
                  <CardHeader>
                    <CardTitle>Báo cáo Hiệu quả Chiến dịch</CardTitle>
                    <CardDescription>
                      Theo dõi tỷ lệ sử dụng, lượt còn lại và ngân sách thực tế
                      đã giảm trên hóa đơn khách hàng.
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
                          {state.vouchers.map((v) => {
                            const remaining = Math.max(
                              0,
                              v.usageLimit - v.heldCount - v.consumedCount,
                            );
                            const discountTotal =
                              v.totalDiscountApplied ??
                              discountSumByCode.get(v.code) ??
                              0;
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
                                    <Badge variant="secondary">
                                      {remaining} lượt
                                    </Badge>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <MetricValue>
                                      {formatVnd(discountTotal)}
                                    </MetricValue>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <Badge variant={health.variant}>
                                      {health.label}
                                    </Badge>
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
            </Tabs>
          </LargeTabsBox>
        </Stack>
      </PageContainer>
    </BackofficeLayout>
  );
}