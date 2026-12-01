import {
  ArrowRight,
  TicketPercent,
  UtensilsCrossed,
} from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerLayout } from "@/src/components/layout/CustomerLayout";
import {
  DineInStepsStrip,
  GridLayout,
  InlineRow,
  MutedText,
  PageContainer,
  PageHeading,
  Stack,
  SurfaceBox,
  TableStatusBadge,
  VoucherPromoCard,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd, hasBitPermission } from "@/src/utils/formatters";

/**
 * Customer-only hotpot culinary portal. Signed-in backoffice staff are
 * automatically redirected to their dedicated role workspace.
 */
function HomePage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    state,
    currentUser,
    selectedTableId,
  } = useRestaurant();

  const canPreviewCustomer =
    searchParams.get("preview") === "1" &&
    (hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE) ||
      hasBitPermission(currentUser.bitmask, PERMISSIONS.PROMO_MANAGE) ||
      hasBitPermission(currentUser.bitmask, PERMISSIONS.MENU_MANAGE));

  if (currentUser.role !== "CUSTOMER" && !canPreviewCustomer) {
    const staffHome =
      currentUser.role === "KITCHEN"
        ? "/kitchen"
        : currentUser.role === "MARKETING"
          ? "/ops/promotions"
          : "/ops/pos";
    return <Navigate to={staffHome} replace />;
  }

  const activeVouchers = state.vouchers.filter((v) => v.isActive);

  const seatedTable = state.tables.find(
    (t) =>
      t.id === selectedTableId &&
      t.status === "OCCUPIED" &&
      t.activeSessionId !== null,
  );
  const seatedSession = seatedTable?.activeSessionId
    ? state.sessions.find((s) => s.id === seatedTable.activeSessionId)
    : undefined;

  const isDinerSeated = Boolean(seatedTable && seatedSession);
  const sessionOrders = seatedSession
    ? state.orders.filter((o) => o.sessionId === seatedSession.id)
    : [];
  const sessionSubtotal = sessionOrders.reduce(
    (sum, o) => sum + o.finalTotal,
    0,
  );

  /** Copies promo code to clipboard with toast notification. */
  function handleCopyVoucher(voucherCode: string): void {
    navigator.clipboard?.writeText(voucherCode);
    toast.success(
      `Đã sao chép mã ${voucherCode}! Nhập mã này tại giỏ hàng để nhận ưu đãi.`,
    );
  }

  return (
    <CustomerLayout
      tableBadgeText={
        isDinerSeated && seatedTable
          ? `Bàn ${seatedTable.tableNumber}`
          : undefined
      }
    >
      <PageContainer>
        <Stack gap="lg">
          <PageHeading
            title="Nhà hàng Lẩu À la carte"
            description={
              "Lẩu nhúng tươi ngon mỗi ngày — chọn nước lẩu, thịt nhúng và " +
              "hải sản ngay tại bàn."
            }
            actions={
              <Button
                onClick={() =>
                  navigate(
                    seatedSession
                      ? `/menu?t=${seatedSession.qrToken}`
                      : "/menu",
                  )
                }
              >
                <UtensilsCrossed />
                {isDinerSeated ? "Tiếp tục gọi món tại bàn" : "Khám phá thực đơn"}
              </Button>
            }
          />

          {isDinerSeated && seatedTable ? (
            <SurfaceBox>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <InlineRow>
                    <strong>Bàn của bạn: Bàn {seatedTable.tableNumber}</strong>
                    <TableStatusBadge status="OCCUPIED" />
                  </InlineRow>
                  <MutedText>
                    {sessionOrders.length > 0
                      ? `Đang phục vụ ${sessionOrders.length} đợt món · ` +
                        `Tạm tính: ${formatVnd(sessionSubtotal)}`
                      : "Đang dùng bữa tại nhà hàng"}
                  </MutedText>
                </Stack>
                <InlineRow>
                  <Button
                    onClick={() => {
                      if (seatedSession) {
                        navigate(`/menu?t=${seatedSession.qrToken}`);
                      } else {
                        navigate("/menu");
                      }
                    }}
                  >
                    Tiếp tục gọi món tại bàn
                    <ArrowRight />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/orders")}
                  >
                    Xem đơn bàn
                  </Button>
                </InlineRow>
              </InlineRow>
            </SurfaceBox>
          ) : null}

          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>
                    <InlineRow>
                      <TicketPercent />
                      <span>Chương trình Ưu đãi &amp; Voucher Hot</span>
                    </InlineRow>
                  </CardTitle>
                  <CardDescription>
                    Áp dụng trực tiếp tại bước xác nhận giỏ hàng khi gọi món
                    qua mã QR tại bàn.
                  </CardDescription>
                </Stack>
                <Badge variant="outline">
                  {activeVouchers.length} ưu đãi khả dụng
                </Badge>
              </InlineRow>
            </CardHeader>
            <CardContent>
              <GridLayout cols={3}>
                {activeVouchers.map((v) => {
                  const discountLabel =
                    v.discountType === "PERCENT"
                      ? `GIẢM ${v.discountValue}%`
                      : `GIẢM ${formatVnd(v.discountValue)}`;
                  const minOrderNote =
                    v.minOrderAmount > 0
                      ? `Đơn từ ${formatVnd(v.minOrderAmount)}`
                      : "Không giới hạn tối thiểu";
                  return (
                    <VoucherPromoCard
                      key={v.code}
                      code={v.code}
                      campaignName={v.campaignName}
                      discountText={discountLabel}
                      minOrderText={minOrderNote}
                      onCopy={() => handleCopyVoucher(v.code)}
                    />
                  );
                })}
              </GridLayout>
            </CardContent>
          </Card>

          <DineInStepsStrip />
        </Stack>
      </PageContainer>
    </CustomerLayout>
  );
}

export default HomePage;
