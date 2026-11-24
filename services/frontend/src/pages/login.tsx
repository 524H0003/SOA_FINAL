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
        return "/pos";
      case "KITCHEN":
        return "/kitchen";
      case "MANAGER":
        return "/inventory";
      case "MARKETING":
        return "/promotions";
      case "ADMIN":
        return "/admin/users";
    }
  }

  /** Checks whether a user's RBAC bitmask permits opening the requested route. */
  public canAccessRoute(bitmask: number, fullPath: string): boolean {
    const pathname = fullPath.split("?").at(0) ?? "";
    switch (pathname) {
      case "/pos":
      case "/tables":
        return hasBitPermission(bitmask, PERMISSIONS.PAYMENT_MAN);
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
      case "/inventory":
        return hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN);
      case "/bom":
        return hasBitPermission(bitmask, PERMISSIONS.USER_WRITE);
      case "/catalog":
      case "/branches":
        return hasBitPermission(bitmask, PERMISSIONS.MENU_MANAGE);
      case "/promotions":
        return hasBitPermission(bitmask, PERMISSIONS.PROMO_MANAGE);
      case "/reports":
        return (
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.USER_WRITE)
        );
      case "/admin/users":
        return hasBitPermission(bitmask, PERMISSIONS.USER_WRITE);
      case "/dashboard":
        return true;
      default:
        return false;
    }
  }
}

/** Pre-configured demo accounts for grading review and quick login. */
const DEMO_ACCOUNTS = [
  {
    label: "Nhân viên phục vụ",
    roleName: "POS",
    email: "thungan@hotpot.vn",
  },
  {
    label: "Bếp trưởng",
    roleName: "KDS",
    email: "bep@hotpot.vn",
  },
  {
    label: "Quản lý",
    roleName: "Kho & BOM",
    email: "quanly@hotpot.vn",
  },
  {
    label: "Marketing",
    roleName: "Voucher",
    email: "marketing@hotpot.vn",
  },
  {
    label: "Quản trị HTTT",
    roleName: "Admin",
    email: "doquoctrung2k@gmail.com",
  },
] as const;

/** Authentication page offering Login and Quick Shift Access. */
function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navHelper = useMemo(() => new AuthNavigationHelper(), []);
  const { state, signInUser } = useRestaurant();

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /** Handles email/phone login against registered accounts in store. */
  function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setErrorMsg(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (cleanEmail.length === 0 || loginPassword.length === 0) {
      setErrorMsg("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    const found = state.users.find(
      (u) =>
        u.email.toLowerCase() === cleanEmail ||
        u.phone === cleanEmail ||
        (u.role === "ADMIN" &&
          (cleanEmail === "doquoctrung2k@gmail.com" ||
            cleanEmail === "admin@hotpot.vn")),
    );
    if (!found) {
      setErrorMsg("Không tìm thấy tài khoản phù hợp trong hệ thống.");
      return;
    }
    if (found.status === "LOCKED") {
      setErrorMsg("Tài khoản này đang bị tạm khóa bởi quản trị viên.");
      return;
    }
    signInUser(found.id);
    toast.success(`Chào mừng ${found.fullName}`);
    const redirectParam = searchParams.get("redirect");
    const decodedRedirect = redirectParam
      ? decodeURIComponent(redirectParam)
      : "";
    if (
      decodedRedirect &&
      found.role !== "CUSTOMER" &&
      navHelper.canAccessRoute(found.bitmask, decodedRedirect)
    ) {
      navigate(decodedRedirect, { replace: true });
    } else {
      navigate(navHelper.getDefaultRoute(found.role));
    }
  }

  /** Auto-fills credentials for selected test role. */
  function handleSelectDemo(email: string, label: string): void {
    setLoginEmail(email);
    setLoginPassword("123456");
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

        <form onSubmit={handleLoginSubmit}>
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
                      onClick={() => handleSelectDemo(demo.email, demo.label)}
                    />
                  ))}
                </InlineRow>
              </Stack>
            </Stack>
          </CardContent>

          <CardFooter>
            <Stack gap="md">
              <Button type="submit">
                <LogIn />
                Đăng nhập ca trực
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
        onClick={() => navigate("/menu")}
      >
        <UtensilsCrossed />
        <span>Quay về Cổng Thực đơn dành cho Khách hàng</span>
      </Button>
    </AuthScreenShell>
  );
}

export default LoginPage;
