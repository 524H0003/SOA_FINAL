import {
  ArrowRight,
  ChefHat,
  CreditCard,
  Package,
  ShieldCheck,
  TicketPercent,
  UtensilsCrossed,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { CustomerLayout } from "@/components/layout/CustomerLayout";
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
  StaffPersonaBanner,
  SurfaceBox,
  TableStatusBadge,
  VoucherPromoCard,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS, type UserRole } from "@/src/types/restaurant";
import {
  formatVnd,
  getRoleLabel,
  hasBitPermission,
} from "@/src/utils/formatters";

/** Staff operational workspace shortcut card configuration. */
interface RoleShortcut {
  /** Role group key. */
  readonly role: UserRole;
  /** Visible operational workspace title. */
  readonly title: string;
  /** Target route opened for this workspace. */
  readonly targetPath: string;
  /** Short task summary for staff. */
  readonly summary: string;
  /** Required 8-bit permission bit. */
  readonly requiredBit: number;
  /** Workspace visual icon. */
  readonly icon: React.JSX.Element;
}

const ROLE_SHORTCUTS: readonly RoleShortcut[] = [
  {
    role: "CUSTOMER",
    title: "Thực đơn QR tại bàn",
    targetPath: "/menu",
    summary: "Quét mã QR tại bàn, chọn món lẩu, áp voucher & theo dõi đơn.",
    requiredBit: 0,
    icon: <UtensilsCrossed />,
  },
  {
    role: "CASHIER",
    title: "Bán hàng POS",
    targetPath: "/pos",
    summary:
      "Hỗ trợ gọi món tại bàn, gom hóa đơn nhiều đợt & xác nhận thu tiền.",
    requiredBit: PERMISSIONS.PAYMENT_MAN,
    icon: <CreditCard />,
  },
  {
    role: "KITCHEN",
    title: "Điều phối Bếp (KDS)",
    targetPath: "/kitchen",
    summary: "Quản lý trạm bếp nóng/lạnh/bar, xuất món & hỗ trợ bưng món.",
    requiredBit: PERMISSIONS.ORDER_PROCESS,
    icon: <ChefHat />,
  },
  {
    role: "MANAGER",
    title: "Kho & Định mức BOM",
    targetPath: "/inventory",
    summary: "Quản lý kho, định mức BOM, kiểm kê cuối ngày & bật/tắt thực đơn.",
    requiredBit: PERMISSIONS.INVENTORY_MAN,
    icon: <Package />,
  },
  {
    role: "MARKETING",
    title: "Chiến dịch Khuyến mãi",
    targetPath: "/promotions",
    summary: "Tạo chiến dịch ưu đãi, mã giảm giá & theo dõi lượt giữ/dùng.",
    requiredBit: PERMISSIONS.PROMO_MANAGE,
    icon: <TicketPercent />,
  },
  {
    role: "ADMIN",
    title: "Tài khoản & Phân quyền",
    targetPath: "/admin/users",
    summary: "Quản trị tài khoản nhân sự và ma trận phân quyền 16-bit.",
    requiredBit: PERMISSIONS.USER_WRITE,
    icon: <ShieldCheck />,
  },
];

const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
  "auto=format&fit=crop&w=1600&q=80";

/**
 * Customer home page showcasing live campaigns, dine-in instructions, and
 * permission-filtered staff workspaces.
 */
function HomePage(): React.JSX.Element {
  const navigate = useNavigate();
  const {
    state,
    currentUser,
    selectedTableId,
    selectBranch,
    switchDemoRole,
    refreshState,
  } = useRestaurant();

  const currentBranch = state.branches.find(
    (b) => b.id === state.activeBranchId,
  );

  const activeVouchers = state.vouchers.filter((v) => v.isActive);
  const heroSlides =
    activeVouchers.length > 0
      ? activeVouchers.map((voucher) => {
          const discount =
            voucher.discountType === "PERCENT"
              ? `Giảm ${voucher.discountValue}%`
              : `Giảm ${formatVnd(voucher.discountValue)}`;
          const minimum =
            voucher.minOrderAmount > 0
              ? ` cho đơn từ ${formatVnd(voucher.minOrderAmount)}`
              : "";
          return {
            title: voucher.campaignName,
            subtitle: `${discount}${minimum}. Mã ưu đãi: ${voucher.code}.`,
            badgeText: `Ưu đãi ${voucher.code}`,
            imageUrl: HERO_IMAGE_URL,
          };
        })
      : [
          {
            title: "Khám phá thực đơn",
            subtitle:
              "Xem các món ăn đang được phục vụ tại chi nhánh nhà hàng.",
            badgeText: "Lẩu À la carte",
            imageUrl: HERO_IMAGE_URL,
          },
        ];

  // Check if customer is currently seated via verified active QR token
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

  /** Navigates directly to permitted operational screen without changing user. */
  function enterRoleWorkspace(shortcut: RoleShortcut): void {
    navigate(shortcut.targetPath);
  }

  /** Copies promo code to clipboard with toast notification. */
  function handleCopyVoucher(voucherCode: string): void {
    navigator.clipboard?.writeText(voucherCode);
    toast.success(
      `Đã sao chép mã ${voucherCode}! Nhập mã này tại giỏ hàng để nhận ưu đãi.`,
    );
  }

  /** Restores initial seed dataset for clean operational state. */
  function handleResetSeed(): void {
    restaurantService.resetDemoData();
    refreshState();
    toast.info("Đã đặt lại dữ liệu vận hành nhà hàng");
  }

  const isCustomer = currentUser.role === "CUSTOMER";
  // Filter staff shortcuts according to active staff permissions
  const authorizedStaffShortcuts = ROLE_SHORTCUTS.filter(
    (item) =>
      item.role !== "CUSTOMER" &&
      hasBitPermission(currentUser.bitmask, item.requiredBit),
  );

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
          {/* Top Branch Header */}
          <PageHeading
            title="Nhà hàng Lẩu À la carte"
            description={
              "Trải nghiệm gọi món nhúng lẩu tại bàn bằng mã QR liên thông " +
              "thời gian thực với Bếp KDS, Phục vụ POS và Kho BOM."
            }
            actions={
              <InlineRow>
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
                {currentUser.role === "ADMIN" ? (
                  <Button variant="outline" size="sm" onClick={handleResetSeed}>
                    Đặt lại dữ liệu ca
                  </Button>
                ) : null}
              </InlineRow>
            }
          />

          {/* Staff Mode: RBAC Persona Greeting Banner */}
          {!isCustomer ? (
            <StaffPersonaBanner
              name={currentUser.fullName}
              roleLabel={getRoleLabel(currentUser.role)}
              bitmaskText="Phiên làm việc nhân sự"
              description={
                "Bạn đang trong ca trực vận hành. Hệ thống tự động phân " +
                "phối quyền truy cập đúng nghiệp vụ được giao."
              }
              onSwitchCustomer={() => switchDemoRole("CUSTOMER")}
            />
          ) : null}

          {/* Hero Promotional Showcase Banner */}
          <HeroShowcase
            slides={heroSlides}
            actions={
              <InlineRow>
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
              </InlineRow>
            }
          />

          {/* Active Seated Table Banner if diner has a session */}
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
                  <Button variant="outline" onClick={() => navigate("/orders")}>
                    Xem đơn bàn
                  </Button>
                </InlineRow>
              </InlineRow>
            </SurfaceBox>
          ) : null}

          {/* Promotional Voucher Cards Section */}
          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>
                    <InlineRow>
                      <TicketPercent />
                      <span>Chương trình Ưu đãi & Voucher Hot</span>
                    </InlineRow>
                  </CardTitle>
                  <CardDescription>
                    Áp dụng trực tiếp tại bước xác nhận giỏ hàng khi gọi món qua
                    mã QR tại bàn.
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

          {/* Customer View: Upcoming Events & Dine-in Guide (No public table map) */}
          {isCustomer ? (
            <>
              <DineInStepsStrip />
            </>
          ) : (
            /* Staff View: STRICT RBAC FILTERED OPERATIONAL WORKSPACES */
            <Card>
              <CardHeader>
                <CardTitle>
                  <InlineRow>
                    <ShieldCheck />
                    <span>
                      Phân hệ Vận hành được cấp quyền cho{" "}
                      {getRoleLabel(currentUser.role)}
                    </span>
                  </InlineRow>
                </CardTitle>
                <CardDescription>
                  Hệ thống bảo mật chỉ hiển thị các phân hệ thuộc thẩm quyền phụ
                  trách của vị trí này.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <GridLayout cols={2}>
                  {authorizedStaffShortcuts.map((item) => (
                    <Card key={item.role}>
                      <CardHeader>
                        <CardTitle>
                          <InlineRow>
                            {item.icon}
                            <span>{item.title}</span>
                          </InlineRow>
                        </CardTitle>
                        <CardDescription>{item.summary}</CardDescription>
                      </CardHeader>
                      <CardFooter>
                        <Button
                          variant="outline"
                          onClick={() => enterRoleWorkspace(item)}
                        >
                          Vào phân hệ
                          <ArrowRight />
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </GridLayout>
              </CardContent>
            </Card>
          )}
        </Stack>
      </PageContainer>
    </CustomerLayout>
  );
}

export default HomePage;
