import { LogIn, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AuthBrandHeader,
  AuthDemoChip,
  AuthScreenShell,
  InlineRow,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { PERMISSIONS, type UserRole } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

/** OOP model helper mapping role defaults and route permissions after sign-in. */
class AuthNavigationHelper {
  /** Resolves default landing route after signing into a role. */
  public getDefaultRoute(role: UserRole): string {
    switch (role) {
      case "CUSTOMER":
        return "/menu";
      case "CASHIER":
        return "/ops/pos";
      case "KITCHEN":
        return "/kitchen";
      case "MANAGER":
        return "/ops/inventory";
      case "MARKETING":
        return "/ops/promotions";
      case "ADMIN":
        return "/admin/users";
    }
  }

  /** Checks whether a user's RBAC bitmask permits opening the requested route. */
  public canAccessRoute(bitmask: number, fullPath: string): boolean {
    const pathname = fullPath.split("?").at(0) ?? "";
    switch (pathname) {
      case "/ops/pos":
        return (
          hasBitPermission(bitmask, PERMISSIONS.PAYMENT_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.ORDER_CREATE)
        );
      case "/ops/tables":
        return (
          hasBitPermission(bitmask, PERMISSIONS.PAYMENT_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.ORDER_CREATE) ||
          hasBitPermission(bitmask, PERMISSIONS.MENU_MANAGE)
        );
      case "/kitchen":
        return (
          hasBitPermission(bitmask, PERMISSIONS.ORDER_PROCESS) ||
          hasBitPermission(bitmask, PERMISSIONS.PAYMENT_MAN)
        );
      case "/kitchen/recipes":
        return (
          hasBitPermission(bitmask, PERMISSIONS.ORDER_PROCESS) ||
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN)
        );
      case "/kitchen/shelf-life":
        return hasBitPermission(bitmask, PERMISSIONS.ORDER_PROCESS);
      case "/ops/inventory":
        return (
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_PRICE_WRITE)
        );
      case "/ops/shelf-life":
        return (
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.SHELF_LIFE_CONFIG)
        );
      case "/ops/bom":
        return hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN);
      case "/ops/catalog":
        return hasBitPermission(bitmask, PERMISSIONS.MENU_MANAGE);
      case "/ops/promotions":
        return hasBitPermission(bitmask, PERMISSIONS.PROMO_MANAGE);
      case "/ops/reports":
        return hasBitPermission(bitmask, PERMISSIONS.REPORT_VIEW);
      case "/admin/users":
        return hasBitPermission(bitmask, PERMISSIONS.USER_WRITE);
      case "/ops/dashboard":
        return true;
      default:
        return false;
    }
  }
}

/** Pre-configured demo accounts seeded in user-auth-service PostgreSQL. */
const DEMO_ACCOUNTS = [
  {
    label: "Nhân viên phục vụ",
    roleName: "POS",
    email: "waiter.q1@hotpot.vn",
    password: "DemoPass123!",
  },
  {
    label: "Bếp trưởng",
    roleName: "KDS",
    email: "kitchen.q1@hotpot.vn",
    password: "DemoPass123!",
  },
  {
    label: "Quản lý",
    roleName: "Kho & BOM",
    email: "manager.q1@hotpot.vn",
    password: "DemoPass123!",
  },
  {
    label: "Marketing",
    roleName: "Voucher",
    email: "marketing@hotpot.vn",
    password: "DemoPass123!",
  },
  {
    label: "Quản trị Hệ thống",
    roleName: "Admin",
    email: "admin@hotpot.vn",
    password: "DemoPass123!",
  },
] as const;

/** Authentication page offering Login and Quick Shift Access. */
function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navHelper = useMemo(() => new AuthNavigationHelper(), []);
  const { loginWithCredentials } = useRestaurant();

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  /** Handles email login against live user-auth-service credentials. */
  async function handleLoginSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMsg(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (cleanEmail.length === 0 || loginPassword.length === 0) {
      setErrorMsg("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    setIsSubmitting(true);
    let result: Awaited<ReturnType<typeof loginWithCredentials>>;
    try {
      result = await loginWithCredentials(cleanEmail, loginPassword);
    } finally {
      setIsSubmitting(false);
    }
    if (!result.ok || !result.data) {
      setErrorMsg(result.message);
      return;
    }
    const loggedInUser = result.data;
    toast.success(`Chào mừng ${loggedInUser.fullName}`);
    const redirectParam = searchParams.get("redirect");
    const decodedRedirect = redirectParam
      ? decodeURIComponent(redirectParam)
      : "";
    if (
      decodedRedirect &&
      loggedInUser.role !== "CUSTOMER" &&
      navHelper.canAccessRoute(loggedInUser.bitmask, decodedRedirect)
    ) {
      navigate(decodedRedirect, { replace: true });
    } else {
      navigate(navHelper.getDefaultRoute(loggedInUser.role));
    }
  }

  /** Auto-fills credentials for selected test role. */
  function handleSelectDemo(
    email: string,
    password: string,
    label: string,
  ): void {
    setLoginEmail(email);
    setLoginPassword(password);
    setErrorMsg(null);
    toast.info(`Đã chọn tài khoản mẫu: ${label}`);
  }

  return (
    <AuthScreenShell>
      <AuthBrandHeader />

      <Card size="default">
        <CardHeader>
          <CardTitle>Đăng nhập Cổng Vận hành</CardTitle>
          <CardDescription>
            Nhập tài khoản ca trực để truy cập theo đúng phân quyền vai trò.
          </CardDescription>
        </CardHeader>

        {errorMsg ? (
          <CardContent>
            <Alert variant="destructive">
              <AlertTitle>Không thể thực hiện</AlertTitle>
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          </CardContent>
        ) : null}

        <form onSubmit={(e) => void handleLoginSubmit(e)}>
          <CardContent>
            <Stack gap="md">
              <Stack gap="xs">
                <Label htmlFor="login-email">Email / Số điện thoại</Label>
                <Input
                  id="login-email"
                  placeholder="Nhập email hoặc số điện thoại..."
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </Stack>
              <Stack gap="xs">
                <Label htmlFor="login-pass">Mật khẩu</Label>
                <Input
                  id="login-pass"
                  type="password"
                  placeholder="Nhập mật khẩu ca trực"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </Stack>

              <Stack gap="xs">
                <CardDescription>
                  Tài khoản mẫu (1-click điền nhanh):
                </CardDescription>
                <InlineRow gap="xs">
                  {DEMO_ACCOUNTS.map((demo) => (
                    <AuthDemoChip
                      key={demo.email}
                      label={demo.label}
                      roleName={demo.roleName}
                      onClick={() =>
                        handleSelectDemo(demo.email, demo.password, demo.label)
                      }
                    />
                  ))}
                </InlineRow>
              </Stack>
            </Stack>
          </CardContent>

          <CardFooter>
            <Stack gap="md">
              <Button type="submit" disabled={isSubmitting}>
                <LogIn />
                {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập ca trực"}
              </Button>
              <CardDescription>
                * Quên mật khẩu? Vui lòng liên hệ Quản lý ca trực hoặc Quản trị
                HTTT để cấp lại mật khẩu/mã PIN trong Cổng Quản trị.
              </CardDescription>
            </Stack>
          </CardFooter>
        </form>
      </Card>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/")}
      >
        <UtensilsCrossed />
        <span>Quay về Trang chủ Khách hàng</span>
      </Button>
    </AuthScreenShell>
  );
}

export default LoginPage;
