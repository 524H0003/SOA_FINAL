import {
  ArrowRight,
  Pencil,
  TicketPercent,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PortalConfigEditorView } from "@/src/components/home/PortalConfigEditorView";
import { CustomerLayout } from "@/src/components/layout/CustomerLayout";
import {
  DineInStepsStrip,
  GridLayout,
  HeroActionButton,
  HeroShowcase,
  InlineRow,
  MutedText,
  PageContainer,
  PageHeading,
  Stack,
  SurfaceBox,
  TableStatusBadge,
  type UpcomingEventItem,
  UpcomingEventsShowcase,
  VoucherPromoCard,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd, hasBitPermission } from "@/src/utils/formatters";

const HERO_BANNER_URL =
  "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
  "auto=format&fit=crop&w=1600&q=80";

/** Curated upcoming in-restaurant events inviting guests to dine in person. */
const UPCOMING_EVENTS: readonly UpcomingEventItem[] = [
  {
    id: "EVT-ACOUSTIC",
    title: "Đêm nhạc Acoustic & Múa mì trực tiếp",
    scheduleText: "Thứ 6 – Chủ Nhật · 19:00 – 21:30",
    locationText: "Áp dụng toàn hệ thống",
    description:
      "Thưởng thức giai điệu Acoustic ấm cúng kết hợp màn biểu diễn " +
      "múa mì thủ công ngay tại bàn tiệc lẩu cuối tuần.",
    perkText: "Tặng 1 phần Mì Trứng Tươi múa tay cho bàn từ 4 khách",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
      "auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "EVT-BIRTHDAY",
    title: "Ưu đãi Sinh nhật — Tặng Nồi Lẩu 2 Ngăn",
    scheduleText: "Trong tuần lễ sinh nhật",
    locationText: "Khách dùng bữa tại nhà hàng",
    description:
      "Kỷ niệm ngày đặc biệt bên gia đình và bạn bè với không gian bàn " +
      "tiệc trang trí tinh tế cùng nghi thức chúc mừng ấm áp.",
    perkText: "Miễn phí 1 Nồi Lẩu trị giá 199.000 đ & gói trang trí bàn",
    imageUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?" +
      "auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "EVT-HAPPYHOUR",
    title: "Happy Hour Trưa — Buffet Rau Nấm 0đ",
    scheduleText: "Thứ 2 – Thứ 6 · 11:00 – 14:00",
    locationText: "Khung giờ vàng bữa trưa",
    description:
      "Bữa trưa thanh nhẹ, giàu dinh dưỡng với quầy rau cải thảo, nấm " +
      "kim châm và nấm đùi gà tươi nhập mới mỗi sáng.",
    perkText: "Tặng Mẹt Rau & Nấm không giới hạn khi gọi từ 2 đĩa thịt",
    imageUrl:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?" +
      "auto=format&fit=crop&w=900&q=80",
  },
];

/**
 * Customer-only hotpot culinary portal. Signed-in backoffice staff are
 * automatically redirected to their dedicated role workspace.
 */
function HomePage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { state, currentUser, selectedTableId, selectBranch, refreshState } =
    useRestaurant();
  const [portalEditOpen, setPortalEditOpen] = useState<boolean>(false);

  const canPreviewCustomer =
    searchParams.get("preview") === "1" &&
    (hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE) ||
      hasBitPermission(currentUser.bitmask, PERMISSIONS.PROMO_MANAGE) ||
      hasBitPermission(currentUser.bitmask, PERMISSIONS.MENU_MANAGE));
  const canEditPortal =
    canPreviewCustomer &&
    (hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE) ||
      hasBitPermission(currentUser.bitmask, PERMISSIONS.PROMO_MANAGE));

  const portalConfig = state.portalConfig ?? {
    slides: [
      {
        title: "Đại tiệc Nhúng Lẩu Thượng Hạng",
        subtitle:
          "Thưởng thức 5 vị nước lẩu truyền thống, thịt bò Wagyu mềm tan " +
          "và hải sản tươi sống mỗi ngày. Gọi món tại bàn tức thì qua mã QR.",
        badgeText: "Ưu đãi độc quyền hôm nay",
        imageUrl: HERO_BANNER_URL,
      },
    ],
    events: UPCOMING_EVENTS,
    announcementActive: false,
    announcementText: "",
  };
  const firstSlide = portalConfig.slides[0] ?? {
    title: "Đại tiệc Nhúng Lẩu Thượng Hạng",
    subtitle: "",
    badgeText: "Ưu đãi độc quyền hôm nay",
    imageUrl: HERO_BANNER_URL,
  };

  if (currentUser.role !== "CUSTOMER" && !canPreviewCustomer) {
    const staffHome =
      currentUser.role === "KITCHEN"
        ? "/kitchen"
        : currentUser.role === "MARKETING"
          ? "/promotions"
          : "/pos";
    return <Navigate to={staffHome} replace />;
  }

  const currentBranch = state.branches.find(
    (b) => b.id === state.activeBranchId,
  );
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
        {portalEditOpen ? (
          <PortalConfigEditorView
            config={portalConfig}
            onBack={() => setPortalEditOpen(false)}
            onSaved={refreshState}
          />
        ) : (
          <Stack gap="lg">
            <PageHeading
              title="Nhà hàng Lẩu À la carte"
              description={
                "Lẩu nhúng tươi ngon mỗi ngày — chọn nước lẩu, thịt nhúng và " +
                "hải sản ngay tại bàn."
              }
              actions={
                <InlineRow>
                  {canEditPortal ? (
                    <Button
                      variant="outline"
                      onClick={() => setPortalEditOpen(true)}
                    >
                      <Pencil />
                      Chỉnh sửa Banner & Thông báo
                    </Button>
                  ) : null}
                  <Select
                    value={state.activeBranchId}
                    onValueChange={(val) => {
                      if (val !== null) {
                        selectBranch(val);
                      }
                    }}
                  >
                    <SelectTrigger aria-label="Chọn chi nhánh">
                      <SelectValue>
                        {currentBranch?.name ?? "Chọn chi nhánh"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {state.branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </InlineRow>
              }
            />

            {portalConfig.announcementActive &&
            portalConfig.announcementText.trim().length > 0 ? (
              <SurfaceBox>
                <InlineRow justify="between">
                  <InlineRow>
                    <Badge variant="secondary">Thông báo</Badge>
                    <span>{portalConfig.announcementText}</span>
                  </InlineRow>
                </InlineRow>
              </SurfaceBox>
            ) : null}

            <HeroShowcase
              title={firstSlide.title}
              subtitle={firstSlide.subtitle}
              badgeText={firstSlide.badgeText}
              imageUrl={firstSlide.imageUrl}
              slides={portalConfig.slides}
              actions={
                <HeroActionButton
                  variant="primary"
                  onClick={() => {
                    if (seatedSession) {
                      navigate(`/menu?t=${seatedSession.qrToken}`);
                    } else {
                      navigate("/menu");
                    }
                  }}
                >
                  <UtensilsCrossed />
                  <span>
                    {isDinerSeated && seatedTable
                      ? `Tiếp tục gọi món · Bàn ${seatedTable.tableNumber}`
                      : "Khám phá Thực đơn tham khảo"}
                  </span>
                </HeroActionButton>
              }
            />

            {isDinerSeated && seatedTable ? (
              <SurfaceBox>
                <InlineRow justify="between">
                  <Stack gap="xs">
                    <InlineRow>
                      <strong>
                        Bàn của bạn: Bàn {seatedTable.tableNumber}
                      </strong>
                      <TableStatusBadge status="OCCUPIED" />
                    </InlineRow>
                    <MutedText>
                      {sessionOrders.length > 0
                        ? `Đang phục vụ ${sessionOrders.length} đợt món · ` +
                          `Tạm tính: ${formatVnd(sessionSubtotal)}`
                        : `Đang dùng bữa tại ${currentBranch?.name ?? "nhà hàng"}`}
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

            <UpcomingEventsShowcase
              heading="Sự kiện & Trải nghiệm sắp tới tại Lẩu À la carte"
              subtitle={
                "Ghé thăm nhà hàng cùng gia đình và bạn bè để trải nghiệm " +
                "ẩm thực lẩu đỉnh cao cùng các ưu đãi đặc biệt trong tháng."
              }
              events={portalConfig.events}
              actionLabel="Xem thực đơn tham khảo"
              onAction={() => navigate("/menu")}
            />

            <DineInStepsStrip />
          </Stack>
        )}
      </PageContainer>
    </CustomerLayout>
  );
}

export default HomePage;
