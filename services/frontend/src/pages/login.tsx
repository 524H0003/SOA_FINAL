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
  AuthScreenShell,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { authApi } from "@/src/services/api/auth";
import { mapApiUserToUserAccount } from "@/src/services/authSession";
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

/** Authentication page backed by the real user-auth service. */
function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navHelper = useMemo(() => new AuthNavigationHelper(), []);
  const { signInUser } = useRestaurant();

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /** Handles email/phone login against the backend auth service. */
  async function handleLoginSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMsg(null);
    const identifier = loginEmail.trim();
    if (identifier.length === 0 || loginPassword.length === 0) {
      setErrorMsg("Vui lòng nhập đầy đủ email/số điện thoại và mật khẩu.");
      return;
    }
    const payload = identifier.includes("@")
      ? { email: identifier.toLowerCase(), password: loginPassword }
      : { phone: identifier, password: loginPassword };
    const result = await authApi.login(payload);
    if (!result.ok) {
      setErrorMsg(result.error.message);
      return;
    }
    const user = mapApiUserToUserAccount(result.data);
    if (user.status === "LOCKED") {
      setErrorMsg("Tài khoản này đang bị tạm khóa bởi quản trị viên.");
      return;
    }
    signInUser(user);
    toast.success(`Chào mừng ${user.fullName}`);
    const redirectParam = searchParams.get("redirect");
    const decodedRedirect = redirectParam
      ? decodeURIComponent(redirectParam)
      : "";
    if (
      decodedRedirect &&
      user.role !== "CUSTOMER" &&
      navHelper.canAccessRoute(user.bitmask, decodedRedirect)
    ) {
      navigate(decodedRedirect, { replace: true });
    } else {
      navigate(navHelper.getDefaultRoute(user.role));
    }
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

      <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
        <UtensilsCrossed />
        <span>Quay về Trang chủ Khách hàng</span>
      </Button>
    </AuthScreenShell>
  );
}

export default LoginPage;
