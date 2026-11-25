import {
  BarChart3,
  BookOpen,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  Loader2,
  LogOut,
  Package,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Store,
  TicketPercent,
  UtensilsCrossed,
} from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { UserProfileMenu } from "@/src/components/layout/UserProfileMenu";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS } from "@/src/types/restaurant";
import { getRoleLabel, hasBitPermission } from "@/src/utils/formatters";

/** Navigation link entry in backoffice collapsible sidebar. */
interface NavItemConfig {
  /** Route path starting with slash. */
  readonly path: string;
  /** Concise Vietnamese navigation label. */
  readonly label: string;
  /** Sidebar group bucket. */
  readonly group: "Vận hành" | "Quản lý" | "Hệ thống";
  /** Minimum RBAC bit required (0 allows all backoffice roles). */
  readonly requiredBit: number;
  /** Optional bitmask where having any matching bit grants access. */
  readonly anyOfMask?: number;
  /** Icon rendered inside menu item. */
  readonly icon: React.JSX.Element;
}

/** Extended CSS properties allowing typed Tailwind sidebar width custom property. */
interface SidebarStyleVars extends CSSProperties {
  /** Expanded sidebar width variable consumed by shadcn Sidebar wrapper. */
  readonly "--sidebar-width": string;
}

const SIDEBAR_STYLE: SidebarStyleVars = {
  "--sidebar-width": "19.5rem",
};

/** Props accepted by BackofficeLayout workspace shell. */
export interface BackofficeLayoutProps {
  /** Main workspace content for the active route. */
  readonly children: React.ReactNode;
  /** Human-readable Vietnamese breadcrumb & header title. */
  readonly sectionTitle: string;
  /** Optional primary action buttons rendered right inside the top header bar. */
  readonly headerActions?: React.ReactNode;
  /** Minimum RBAC permission bit required to access this page. */
  readonly requiredBit?: number;
  /** Optional bitmask where having any matching bit grants access. */
  readonly anyOfMask?: number;
}

const BACKOFFICE_NAV: readonly NavItemConfig[] = [
  {
    path: "/pos",
    label: "Bán hàng POS",
    group: "Vận hành",
    requiredBit: PERMISSIONS.PAYMENT_MAN,
    icon: <CreditCard />,
  },
  {
    path: "/tables",
    label: "Quản lý Bàn ăn",
    group: "Vận hành",
    requiredBit: PERMISSIONS.PAYMENT_MAN,
    icon: <QrCode />,
  },
  {
    path: "/kitchen",
    label: "KDS",
    group: "Vận hành",
    requiredBit: 0,
    anyOfMask: PERMISSIONS.ORDER_PROCESS | PERMISSIONS.PAYMENT_MAN,
    icon: <ChefHat />,
  },
  {
    path: "/kitchen/recipes",
    label: "Công thức & BOM",
    group: "Vận hành",
    requiredBit: 0,
    anyOfMask:
      PERMISSIONS.ORDER_PROCESS |
      PERMISSIONS.INVENTORY_MAN |
      PERMISSIONS.USER_WRITE,
    icon: <BookOpen />,
  },
  {
    path: "/kitchen/shelf-life",
    label: "In tem Date",
    group: "Vận hành",
    requiredBit: PERMISSIONS.ORDER_PROCESS,
    icon: <Clock />,
  },
  {
    path: "/inventory",
    label: "Quản lý Kho",
    group: "Quản lý",
    requiredBit: PERMISSIONS.INVENTORY_MAN,
    icon: <Package />,
  },
  {
    path: "/shelf-life",
    label: "Kiểm soát Date",
    group: "Quản lý",
    requiredBit: PERMISSIONS.INVENTORY_MAN,
    icon: <Clock />,
  },
  {
    path: "/catalog",
    label: "Thực đơn món ăn",
    group: "Quản lý",
    requiredBit: PERMISSIONS.MENU_MANAGE,
    icon: <UtensilsCrossed />,
  },
  {
    path: "/branches",
    label: "Chi nhánh phục vụ",
    group: "Quản lý",
    requiredBit: PERMISSIONS.MENU_MANAGE,
    icon: <Store />,
  },
  {
    path: "/promotions",
    label: "Khuyến mãi (MKT)",
    group: "Quản lý",
    requiredBit: PERMISSIONS.PROMO_MANAGE,
    icon: <TicketPercent />,
  },
  {
    path: "/reports",
    label: "Báo cáo",
    group: "Quản lý",
    requiredBit: 0,
    anyOfMask: PERMISSIONS.INVENTORY_MAN | PERMISSIONS.USER_WRITE,
    icon: <BarChart3 />,
  },
  {
    path: "/admin/users",
    label: "Phân quyền RBAC",
    group: "Hệ thống",
    requiredBit: PERMISSIONS.USER_WRITE,
    icon: <ShieldCheck />,
  },
];

/**
 * Collapsible SaaS workspace shell with RBAC filtering, Ctrl+K Command Palette,
 * and high-end floating User Profile Dropdown.
 */
export function BackofficeLayout({
  children,
  sectionTitle,
  headerActions,
  requiredBit = 0,
  anyOfMask,
}: BackofficeLayoutProps): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    state,
    currentUser,
    isAuthenticated,
    isSwitchingBranch,
    switchingBranchName,
    switchDemoRole,
    selectBranch,
  } = useRestaurant();

  const activeBranch = state.branches.find((b) => b.id === state.activeBranchId);
  const firstAllowedNav = BACKOFFICE_NAV.find((item) => {
    if (
      item.requiredBit !== 0 &&
      !hasBitPermission(currentUser.bitmask, item.requiredBit)
    ) {
      return false;
    }
    if (
      item.anyOfMask !== undefined &&
      (currentUser.bitmask & item.anyOfMask) === 0
    ) {
      return false;
    }
    return true;
  });
  const homePath = firstAllowedNav?.path ?? "/";
  const activeBranches = state.branches.filter((b) => b.isActive);
  const isAdmin = currentUser.role === "ADMIN";
  const groups: readonly ("Vận hành" | "Quản lý" | "Hệ thống")[] = [
    "Vận hành",
    "Quản lý",
    "Hệ thống",
  ];

  const bitAuthorized = anyOfMask
    ? (currentUser.bitmask & anyOfMask) !== 0
    : hasBitPermission(currentUser.bitmask, requiredBit);

  const isAuthorized =
    isAuthenticated &&
    currentUser.status === "ACTIVE" &&
    currentUser.role !== "CUSTOMER" &&
    bitAuthorized;

  useEffect(() => {
    if (!isAuthenticated || currentUser.role === "CUSTOMER") {
      const target = encodeURIComponent(
        location.pathname + location.search,
      );
      navigate(`/login?redirect=${target}`, { replace: true });
    }
  }, [
    isAuthenticated,
    currentUser.role,
    navigate,
    location.pathname,
    location.search,
  ]);

  if (!isAuthenticated || currentUser.role === "CUSTOMER") {
    return <div className="min-h-screen bg-background" />;
  }

  const headerBarCls =
    "sticky top-0 z-30 flex min-h-20 shrink-0 flex-wrap items-center " +
    "justify-between gap-4 border-b bg-background/95 px-5 py-3.5 sm:px-8 " +
    "backdrop-blur-lg shadow-xs";

  return (
    <SidebarProvider style={SIDEBAR_STYLE}>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarHeader className="p-3.5">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                className="h-14 rounded-xl gap-3"
                onClick={() => navigate(homePath)}
                tooltip="Lẩu À la carte"
              >
                <div
                  className={
                    "flex size-10 items-center justify-center " +
                    "rounded-xl bg-orange-500/15 text-orange-600 shrink-0"
                  }
                >
                  <Flame className="size-5" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-base font-extrabold tracking-tight">
                    Lẩu À la carte
                  </span>
                  {!isAdmin ? (
                    <span className="text-xs text-muted-foreground truncate">
                      {activeBranch?.name ?? "Chi nhánh Q1"}
                    </span>
                  ) : null}
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          {isAdmin ? (
            <div className="pt-1.5 group-data-[collapsible=icon]:hidden">
              <Select
                value={state.activeBranchId}
                disabled={isSwitchingBranch}
                onValueChange={(val) => {
                  if (val) {
                    selectBranch(val);
                  }
                }}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue>
                    {activeBranch?.name ?? "Chọn chi nhánh..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeBranches.map((br) => (
                    <SelectItem key={br.id} value={br.id}>
                      {br.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </SidebarHeader>

        <SidebarContent>
          {groups.map((grpName) => {
            const visibleItems = BACKOFFICE_NAV.filter((item) => {
              if (item.group !== grpName) {
                return false;
              }
              if (item.anyOfMask) {
                return (currentUser.bitmask & item.anyOfMask) !== 0;
              }
              return hasBitPermission(currentUser.bitmask, item.requiredBit);
            });
            if (visibleItems.length === 0) {
              return null;
            }
            return (
              <SidebarGroup key={grpName}>
                <SidebarGroupLabel
                  className={
                    "text-xs font-bold uppercase tracking-wider " +
                    "text-muted-foreground px-4 py-2.5"
                  }
                >
                  {grpName}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-2.5 px-3">
                    {visibleItems.map((item) => (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          isActive={location.pathname === item.path}
                          tooltip={item.label}
                          className={
                            "h-13 px-4 rounded-xl gap-3.5 [&>svg]:size-5 " +
                            "text-base font-semibold " +
                            "data-active:bg-primary " +
                            "data-active:text-primary-foreground " +
                            "data-active:hover:bg-primary/90 " +
                            "data-active:hover:text-primary-foreground " +
                            "data-active:shadow-sm"
                          }
                          onClick={() => navigate(item.path)}
                        >
                          {item.icon}
                          <span className="truncate">{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
        </SidebarContent>

        <SidebarFooter className="p-3.5 border-t">
          <SidebarMenu className="gap-2">
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Đăng xuất ca trực"
                className={
                  "h-11 px-3.5 rounded-xl gap-3 [&>svg]:size-5 " +
                  "hover:bg-destructive/10"
                }
                onClick={() => {
                  switchDemoRole("CUSTOMER");
                  navigate("/");
                }}
              >
                <LogOut className="text-destructive" />
                <span className="text-sm font-bold text-destructive">
                  Đăng xuất ca trực
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0">
        <header className={headerBarCls}>
          <div className="flex items-center gap-3.5 min-w-0">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6" />
            <h1
              className={
                "text-xl sm:text-2xl font-extrabold tracking-tight " +
                "text-foreground truncate"
              }
            >
              {sectionTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerActions}
            <UserProfileMenu />
          </div>
        </header>

        <div className="flex-1 min-w-0">
          {isSwitchingBranch ? (
            <div className="flex min-h-[60vh] items-center justify-center p-6">
              <div className="flex flex-col items-center gap-3 text-center">
                <Loader2 className="size-8 animate-spin text-primary" />
                <strong className="text-base font-bold text-foreground">
                  Đang đồng bộ dữ liệu {switchingBranchName}...
                </strong>
                <span className="text-sm text-muted-foreground">
                  Vui lòng chờ hệ thống tải bàn ăn, đơn bếp và tồn kho chi
                  nhánh mới.
                </span>
              </div>
            </div>
          ) : isAuthorized ? (
            children
          ) : (
            <div className="mx-auto max-w-lg px-4 py-16">
              <Card>
                <CardHeader>
                  <CardTitle>
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-5 text-destructive" />
                      <span>Không có quyền truy cập phân hệ này</span>
                    </div>
                  </CardTitle>
                  <CardDescription>
                    {`Tài khoản ${getRoleLabel(currentUser.role)} ` +
                      `(Bitmask ${currentUser.bitmask}) không có thẩm ` +
                      `quyền truy cập mục "${sectionTitle}".`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2.5">
                    <Button onClick={() => navigate("/")}>
                      Về Cổng Khách hàng
                    </Button>
                    {currentUser.role === "CASHIER" ? (
                      <Button
                        variant="outline"
                        onClick={() => navigate("/pos")}
                      >
                        Về Bán hàng POS
                      </Button>
                    ) : currentUser.role === "KITCHEN" ? (
                      <Button
                        variant="outline"
                        onClick={() => navigate("/kitchen")}
                      >
                        Về Điều phối Bếp (KDS)
                      </Button>
                    ) : currentUser.role === "MANAGER" ? (
                      <Button
                        variant="outline"
                        onClick={() => navigate("/inventory")}
                      >
                        Về Kho & BOM
                      </Button>
                    ) : currentUser.role === "MARKETING" ? (
                      <Button
                        variant="outline"
                        onClick={() => navigate("/promotions")}
                      >
                        Về Khuyến mãi
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
