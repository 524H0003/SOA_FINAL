import {
  ArrowRight,
  ChefHat,
  CreditCard,
  Image,
  Package,
  ShieldCheck,
  TicketPercent,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  StaffPersonaBanner,
  SurfaceBox,
  TableStatusBadge,
  type UpcomingEventItem,
  UpcomingEventsShowcase,
  VoucherPromoCard,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
import {
  PERMISSIONS,
  type UserRole,
} from "@/src/types/restaurant";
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
    summary: "Hỗ trợ gọi món tại bàn, gom hóa đơn nhiều đợt & xác nhận thu tiền.",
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
    summary: "Quản trị tài khoản nhân sự và ma trận phân quyền 8-bit.",
    requiredBit: PERMISSIONS.USER_WRITE,
    icon: <ShieldCheck />,
  },
];

/** Visual preset option for hero banner customizer. */
interface BannerPreset {
  /** Descriptive Vietnamese preset title. */
  readonly name: string;
  /** High-resolution image asset URL. */
  readonly url: string;
}

/** Curated hotpot culinary background presets for vivid banner customizer. */
const BANNER_PRESETS: readonly BannerPreset[] = [
  {
    name: "Lẩu Tứ Xuyên Cay Tê Hoàng Kim",
    url:
      "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Lẩu Nấm Dưỡng Sinh Thượng Hạng",
    url:
      "https://images.unsplash.com/photo-1569058242252-623df46b5025?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Lẩu Thái Tom Yum Hải Sản",
    url:
      "https://images.unsplash.com/photo-1559847844-5315695dadae?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Bò Wagyu & Nước Lẩu Collagen",
    url:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
];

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
 * Modern hotpot culinary portal showcasing upcoming restaurant events,
 * promotional vouchers, dine-in instructions, and 8-bit RBAC workspaces.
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

  const [bannerImg, setBannerImg] = useState<string>(
    BANNER_PRESETS[0]?.url ?? "",
  );
  const [bgDialogOpen, setBgDialogOpen] = useState<boolean>(false);
  const [customUrl, setCustomUrl] = useState<string>("");

  const currentBranch = state.branches.find(
    (b) => b.id === state.activeBranchId,
  );

  const activeVouchers = state.vouchers.filter((v) => v.isActive);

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

  /** Applies a new custom background URL to hero showcase banner. */
  function handleApplyCustomBackground(): void {
    const clean = customUrl.trim();
    if (clean.length > 0) {
      setBannerImg(clean);
      setBgDialogOpen(false);
      setCustomUrl("");
      toast.success("Đã cập nhật ảnh nền bìa lẩu mới thành công!");
    }
  }

  /** Restores initial seed dataset for clean operational state. */
  function handleResetSeed(): void {
    restaurantService.resetDemoData();
    refreshState();
    toast.info("Đã đặt lại dữ liệu vận hành nhà hàng");
  }

  const isCustomer = currentUser.role === "CUSTOMER";
  const canManageBanner =
    !isCustomer &&
    (hasBitPermission(currentUser.bitmask, PERMISSIONS.PROMO_MANAGE) ||
      currentUser.role === "ADMIN" ||
      currentUser.role === "MANAGER" ||
      currentUser.role === "MARKETING");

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
            title="Đại tiệc Nhúng Lẩu Thượng Hạng"
            subtitle={
              "Thưởng thức 5 vị nước lẩu truyền thống, thịt bò Wagyu mềm tan " +
              "và hải sản tươi sống mỗi ngày. Gọi món tại bàn tức thì qua mã QR."
            }
            badgeText="Ưu đãi độc quyền hôm nay"
            imageUrl={bannerImg}
            onChangeBackground={
              canManageBanner ? () => setBgDialogOpen(true) : undefined
            }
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
                {canManageBanner ? (
                  <HeroActionButton
                    variant="glass"
                    onClick={() => setBgDialogOpen(true)}
                  >
                    <Image />
                    <span>Cấu hình Banner (Marketing/IT)</span>
                  </HeroActionButton>
                ) : null}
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

          {/* Customer View: Upcoming Events & Dine-in Guide (No public table map) */}
          {isCustomer ? (
            <>
              <UpcomingEventsShowcase
                heading="Sự kiện & Trải nghiệm sắp tới tại Lẩu À la carte"
                subtitle={
                  "Ghé thăm nhà hàng cùng gia đình và bạn bè để trải nghiệm " +
                  "ẩm thực lẩu đỉnh cao cùng các ưu đãi đặc biệt trong tháng."
                }
                events={UPCOMING_EVENTS}
                actionLabel="Xem thực đơn tham khảo"
                onAction={() => navigate("/menu")}
              />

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

      {/* Banner Background Customizer Dialog */}
      <Dialog open={bgDialogOpen} onOpenChange={setBgDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cấu hình Ảnh bìa Quảng cáo & Banner</DialogTitle>
            <DialogDescription>
              Quản lý trưởng hoặc Marketing/IT cập nhật liên kết hình ảnh chiến
              dịch hoặc chọn từ bộ sưu tập chuẩn của chuỗi.
            </DialogDescription>
          </DialogHeader>

          <Stack gap="md">
            <Stack gap="xs">
              <Label htmlFor="custom-bg-input">
                Liên kết ảnh bìa chiến dịch (URL ảnh từ CDN / IT):
              </Label>
              <InlineRow>
                <Input
                  id="custom-bg-input"
                  placeholder="Dán đường dẫn ảnh banner..."
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                />
                <Button
                  disabled={customUrl.trim().length === 0}
                  onClick={handleApplyCustomBackground}
                >
                  Áp dụng URL
                </Button>
              </InlineRow>
            </Stack>

            <Stack gap="xs">
              <Label>Hoặc chọn nhanh từ bộ sưu tập ảnh chuẩn:</Label>
              <GridLayout cols={2}>
                {BANNER_PRESETS.map((preset) => (
                  <SurfaceBox key={preset.name}>
                    <Stack gap="xs">
                      <strong>{preset.name}</strong>
                      <Button
                        size="xs"
                        variant={
                          bannerImg === preset.url ? "default" : "outline"
                        }
                        onClick={() => {
                          setBannerImg(preset.url);
                          setBgDialogOpen(false);
                          toast.success(`Đã áp dụng ảnh banner: ${preset.name}`);
                        }}
                      >
                        {bannerImg === preset.url ? "Đang dùng" : "Chọn ảnh"}
                      </Button>
                    </Stack>
                  </SurfaceBox>
                ))}
              </GridLayout>
            </Stack>
          </Stack>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBannerImg(BANNER_PRESETS[0]?.url ?? "");
                setBgDialogOpen(false);
                toast.info("Đã đặt lại ảnh bìa mặc định");
              }}
            >
              Đặt lại mặc định
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CustomerLayout>
  );
}

export default HomePage;
