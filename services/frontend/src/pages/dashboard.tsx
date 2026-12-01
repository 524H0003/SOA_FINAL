import { ArrowRight, BellRing, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardFeedbackSection } from "@/components/dashboard/DashboardFeedbackSection";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  GridLayout,
  InlineRow,
  KpiTile,
  MutedText,
  PageContainer,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { computeAvailableStock } from "@/src/services/real-service/utils";
import { PERMISSIONS } from "@/src/types/restaurant";
import {
  formatTimeShort,
  formatVnd,
  hasBitPermission,
} from "@/src/utils/formatters";

/**
 * Role-aware operational dashboard displaying spacious 2x2 branch-scoped KPI
 * tiles and pending table assistance requests.
 */
function DashboardPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { state, currentUser, refreshState } = useRestaurant();

  const branchTables = state.tables.filter(
    (t) => t.branchId === state.activeBranchId,
  );
  const occupiedCount = branchTables.filter(
    (t) => t.status === "OCCUPIED",
  ).length;

  const branchOrders = state.orders.filter(
    (o) => o.branchId === state.activeBranchId && o.status !== "CANCELLED",
  );
  const shiftRevenue = branchOrders
    .filter((o) => o.paymentStatus !== "UNPAID")
    .reduce((sum, o) => sum + o.finalTotal, 0);
  const branchReviews = state.reviews.filter(
    (review) => review.branchId === state.activeBranchId,
  );

  const unpaidOrders = branchOrders.filter((o) => o.paymentStatus === "UNPAID");
  const unpaidTotal = unpaidOrders.reduce((sum, o) => sum + o.finalTotal, 0);
  const unpaidTableCount = new Set(unpaidOrders.map((o) => o.tableId)).size;

  const pendingKitchenCount = branchOrders.filter(
    (o) => o.status === "PENDING_KITCHEN",
  ).length;
  const preparingCount = branchOrders.filter(
    (o) => o.status === "PREPARING",
  ).length;
  const servedCount = branchOrders.filter((o) => o.status === "SERVED").length;
  const kitchenActiveCount = pendingKitchenCount + preparingCount;

  const branchWarehouseIds = new Set(
    state.warehouses
      .filter((w) => w.branchId === state.activeBranchId)
      .map((w) => w.id),
  );
  const branchLowStockCount = state.ingredients.filter(
    (ing) =>
      branchWarehouseIds.has(ing.warehouseId) &&
      computeAvailableStock(ing) <= ing.minThreshold,
  ).length;

  const branchCalls = state.serviceCalls.filter(
    (c) => c.branchId === state.activeBranchId && !c.resolved,
  );

  const isServiceStaff = currentUser.role === "CASHIER";
  const isKitchenStaff = currentUser.role === "KITCHEN";
  const canViewInventory = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.INVENTORY_MAN,
  );
  const canOpenPos = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.PAYMENT_MAN,
  );
  const canProcessOrders = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.ORDER_PROCESS,
  );
  const canViewServiceCalls = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.ORDER_CREATE,
  );

  /** Marks a customer table request as attended by staff. */
  async function handleResolveCall(callId: string): Promise<void> {
    await restaurantService.resolveServiceCall(callId);
    refreshState();
  }

  /** Renders a compact KPI shortcut button when the role has permission. */
  function renderKpiLink(label: string, path: string): React.JSX.Element {
    return (
      <Button variant="ghost" size="xs" onClick={() => navigate(path)}>
        {label}
        <ArrowRight />
      </Button>
    );
  }

  return (
    <BackofficeLayout
      sectionTitle="Tổng quan ca trực"
      anyOfMask={
        PERMISSIONS.USER_WRITE |
        PERMISSIONS.INVENTORY_MAN |
        PERMISSIONS.PAYMENT_MAN
      }
    >
      <PageContainer>
        <Stack gap="lg">
          <GridLayout cols={2}>
            {isServiceStaff ? (
              <>
                <KpiTile
                  size="lg"
                  label="Bàn đang phục vụ"
                  value={`${occupiedCount} / ${branchTables.length} bàn`}
                  hint="Quản lý mở bàn & mã QR"
                  action={renderKpiLink("Sơ đồ bàn", "/tables")}
                />
                <KpiTile
                  size="lg"
                  label="Bàn chờ thanh toán"
                  value={`${unpaidTableCount} bàn`}
                  hint={`Tổng chờ thu: ${formatVnd(unpaidTotal)}`}
                  action={renderKpiLink("Bán hàng POS", "/pos")}
                />
                <KpiTile
                  size="lg"
                  label="Món sẵn sàng bưng"
                  value={`${servedCount} đơn`}
                  hint="Bếp đã xuất ra quầy"
                  action={renderKpiLink("Mở KDS", "/kitchen")}
                />
                <KpiTile
                  size="lg"
                  label="Yêu cầu hỗ trợ"
                  value={`${branchCalls.length} yêu cầu`}
                  hint="Chuông gọi phục vụ chưa xử lý"
                />
              </>
            ) : isKitchenStaff ? (
              <>
                <KpiTile
                  size="lg"
                  label="Đơn chờ bếp nhận"
                  value={`${pendingKitchenCount} đơn`}
                  hint="Cần xác nhận và lấy nguyên liệu"
                  action={renderKpiLink("Mở KDS", "/kitchen")}
                />
                <KpiTile
                  size="lg"
                  label="Đơn đang chế biến"
                  value={`${preparingCount} đơn`}
                  hint="Đang nấu tại các trạm"
                  action={renderKpiLink("Mở KDS", "/kitchen")}
                />
                <KpiTile
                  size="lg"
                  label="Đã xuất chờ bưng"
                  value={`${servedCount} đơn`}
                  hint="Đợi phục vụ mang ra bàn"
                />
                <KpiTile
                  size="lg"
                  label="Bàn đang phục vụ"
                  value={`${occupiedCount} / ${branchTables.length} bàn`}
                  hint="Công suất bàn hiện tại"
                />
              </>
            ) : (
              <>
                <KpiTile
                  size="lg"
                  label="Doanh thu trong ca"
                  value={formatVnd(shiftRevenue)}
                  hint="Tổng thu tiền mặt & trực tuyến"
                  action={canOpenPos ? renderKpiLink("POS", "/pos") : undefined}
                />
                <KpiTile
                  size="lg"
                  label="Bàn đang phục vụ"
                  value={`${occupiedCount} / ${branchTables.length} bàn`}
                  hint="Công suất bàn chi nhánh"
                  action={
                    canProcessOrders
                      ? renderKpiLink("Sơ đồ bàn", "/tables")
                      : undefined
                  }
                />
                <KpiTile
                  size="lg"
                  label="Đơn bếp đang xử lý"
                  value={`${kitchenActiveCount} đơn`}
                  hint="Gồm đơn chờ nhận và đang nấu"
                  action={
                    canProcessOrders
                      ? renderKpiLink("Bếp KDS", "/kitchen")
                      : undefined
                  }
                />
                <KpiTile
                  size="lg"
                  label="Nguyên liệu sắp hết"
                  value={`${branchLowStockCount} nguyên liệu`}
                  hint="Tồn khả dụng chạm ngưỡng tối thiểu"
                  action={
                    canViewInventory
                      ? renderKpiLink("Xem kho", "/inventory")
                      : undefined
                  }
                />
              </>
            )}
          </GridLayout>

          {!isServiceStaff && !isKitchenStaff ? (
            <DashboardFeedbackSection reviews={branchReviews} />
          ) : null}

          {canViewServiceCalls ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  <InlineRow>
                    <BellRing />
                    <span>
                      Yêu cầu hỗ trợ từ bàn
                      {branchCalls.length > 0 ? ` (${branchCalls.length})` : ""}
                    </span>
                  </InlineRow>
                </CardTitle>
                <CardDescription>
                  Chuông gọi phục vụ do khách gửi trực tiếp từ bàn ăn.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {branchCalls.length === 0 ? (
                  <MutedText>
                    Hiện không có yêu cầu hỗ trợ nào đang chờ từ bàn.
                  </MutedText>
                ) : (
                  <Stack gap="sm">
                    {branchCalls.map((call) => (
                      <SurfaceBox key={call.id}>
                        <InlineRow justify="between">
                          <Stack gap="xs">
                            <InlineRow>
                              <Badge>Bàn {call.tableNumber}</Badge>
                              <strong>{call.requestType}</strong>
                            </InlineRow>
                            <MutedText>
                              Gửi lúc {formatTimeShort(call.createdAt)}
                            </MutedText>
                          </Stack>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResolveCall(call.id)}
                          >
                            <CheckCircle2 />
                            Đã xử lý
                          </Button>
                        </InlineRow>
                      </SurfaceBox>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          ) : null}
        </Stack>
      </PageContainer>
    </BackofficeLayout>
  );
}

export default DashboardPage;
