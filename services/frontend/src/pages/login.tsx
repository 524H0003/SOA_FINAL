import { LogIn, UtensilsCrossed } from "lucide-react";
import { useMemo, useRef, useState } from "react";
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
  FormFieldError,
  InlineRow,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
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

  /** Checks whether a user's 16-bit RBAC bitmask permits opening the route. */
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
        return (
          hasBitPermission(bitmask, PERMISSIONS.ORDER_PROCESS) ||
          hasBitPermission(bitmask, PERMISSIONS.SHELF_LIFE_CONFIG)
        );
      case "/inventory":
        return hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN);
      case "/bom":
        return (
          hasBitPermission(bitmask, PERMISSIONS.USER_WRITE) ||
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN)
        );
      case "/catalog":
      case "/branches":
        return hasBitPermission(bitmask, PERMISSIONS.MENU_MANAGE);
      case "/promotions":
        return hasBitPermission(bitmask, PERMISSIONS.PROMO_MANAGE);
      case "/reports":
        return (
          hasBitPermission(bitmask, PERMISSIONS.REPORT_VIEW) ||
          hasBitPermission(bitmask, PERMISSIONS.INVENTORY_MAN) ||
          hasBitPermission(bitmask, PERMISSIONS.USER_WRITE)
        );
      case "/admin/users":
        return hasBitPermission(bitmask, PERMISSIONS.USER_WRITE);
      case "/dashboard":
        return (
          (bitmask &
            (PERMISSIONS.USER_WRITE |
              PERMISSIONS.INVENTORY_MAN |
              PERMISSIONS.PAYMENT_MAN)) !==
          0
        );
      default:
        return false;
    }
  }
}

/** Seeded staff accounts aligned with Phase 1 user-auth-service fixtures. */
const DEMO_ACCOUNTS: readonly {
  readonly label: string;
  readonly roleName: string;
  readonly email: string;
  readonly password: string;
}[] = [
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
    label: "Quản trị HTTT",
    roleName: "Admin",
    email: "admin@hotpot.vn",
    password: "DemoPass123!",
  },
];

/** Authentication page using HttpOnly cookie login and accessible validation. */
function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navHelper = useMemo(() => new AuthNavigationHelper(), []);
  const { loginWithCredentials } = useRestaurant();

  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  /** Validates fields, announces errors accessibly, and signs in via API. */
  async function handleLoginSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setServerError(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    const nextEmailError =
      cleanEmail.length === 0
        ? "Vui lòng nhập email tài khoản ca trực."
        : !cleanEmail.includes("@")
          ? "Địa chỉ email không đúng định dạng."
          : null;
    const nextPasswordError =
      loginPassword.length === 0 ? "Vui lòng nhập mật khẩu ca trực." : null;

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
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
      setServerError(result.message);
      emailRef.current?.focus();
      return;
    }

    const signedIn = result.data;
    toast.success(`Chào mừng ${signedIn.fullName}`);
    const redirectParam = searchParams.get("redirect");
    const decodedRedirect = redirectParam
      ? decodeURIComponent(redirectParam)
      : "";
    if (
      decodedRedirect &&
      signedIn.role !== "CUSTOMER" &&
      navHelper.canAccessRoute(signedIn.bitmask, decodedRedirect)
    ) {
      navigate(decodedRedirect, { replace: true });
    } else {
      navigate(navHelper.getDefaultRoute(signedIn.role));
    }
  }

  /** Auto-fills seeded credentials for selected staff role. */
  function handleSelectDemo(
    email: string,
    password: string,
    label: string,
  ): void {
    setLoginEmail(email);
    setLoginPassword(password);
    setEmailError(null);
    setPasswordError(null);
    setServerError(null);
    toast.info(`Đã chọn tài khoản mẫu: ${label}`);
  }

  return (
    <AuthScreenShell>
      <AuthBrandHeader />

      <Card size="default">
        <CardHeader>
          <CardTitle>Đăng nhập Cổng Vận hành</CardTitle>
          <CardDescription>
            Xác thực bảo mật qua HttpOnly Cookie theo phân quyền 16-bit RBAC.
          </CardDescription>
        </CardHeader>

        {serverError ? (
          <CardContent>
            <Alert variant="destructive" role="alert">
              <AlertTitle>Không thể đăng nhập</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          </CardContent>
        ) : null}

        <form noValidate onSubmit={(e) => void handleLoginSubmit(e)}>
          <CardContent>
            <Stack gap="md">
              <Stack gap="xs">
                <Label htmlFor="login-email">Email nhân sự</Label>
                <Input
                  ref={emailRef}
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={
                    emailError ? "login-email-error" : undefined
                  }
                  placeholder="Nhập email tài khoản..."
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    if (emailError) {
                      setEmailError(null);
                    }
                  }}
                />
                {emailError ? (
                  <div id="login-email-error">
                    <FormFieldError message={emailError} />
                  </div>
                ) : null}
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="login-pass">Mật khẩu</Label>
                <Input
                  ref={passwordRef}
                  id="login-pass"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={passwordError ? "true" : "false"}
                  aria-describedby={
                    passwordError ? "login-pass-error" : undefined
                  }
                  placeholder="Nhập mật khẩu ca trực"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (passwordError) {
                      setPasswordError(null);
                    }
                  }}
                />
                {passwordError ? (
                  <div id="login-pass-error">
                    <FormFieldError message={passwordError} />
                  </div>
                ) : null}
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
                {isSubmitting ? "Đang xác thực..." : "Đăng nhập ca trực"}
              </Button>
              <CardDescription>
                * Quên mật khẩu? Vui lòng liên hệ Quản lý ca trực hoặc Quản trị
                HTTT để cấp lại mật khẩu trong Cổng Quản trị.
              </CardDescription>
            </Stack>
          </CardFooter>
        </form>
      </Card>

      <Button variant="ghost" size="sm" onClick={() => navigate("/menu")}>
        <UtensilsCrossed />
        <span>Quay về Cổng Thực đơn dành cho Khách hàng</span>
      </Button>
    </AuthScreenShell>
  );
}

export default LoginPage;
