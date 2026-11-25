import {
  ArrowLeft,
  BellRing,
  Flame,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { UserProfileMenu } from "@/src/components/layout/UserProfileMenu";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { formatVnd } from "@/src/utils/formatters";

/** Props accepted by CustomerLayout shell. */
export interface CustomerLayoutProps {
  /** Page body content rendered inside responsive container. */
  readonly children: React.ReactNode;
  /** Optional click handler to open slide-over cart drawer on /menu. */
  readonly onOpenCart?: () => void;
  /** Optional click handler to open call-server assistance dialog. */
  readonly onCallService?: () => void;
  /** Optional custom subtitle replacing default branch info. */
  readonly tableBadgeText?: string;
  /** Whether the diner holds an active seated table session. */
  readonly isSeated?: boolean;
  /** Display mode: standard brand portal or focused customer table ordering. */
  readonly mode?: "standard" | "table-focus";
  /** Optional back click handler for focused mode. */
  readonly onBack?: () => void;
  /** Header title displayed in focused mode. */
  readonly focusTitle?: string;
  /** Optional container max-width matching the page content container. */
  readonly containerSize?: "medium" | "spacious" | "wide";
}

/**
 * Modern responsive customer dining header & shell inspired by leading
 * QR Order & Pay applications.
 */
export function CustomerLayout({
  children,
  onOpenCart,
  onCallService,
  tableBadgeText,
  isSeated,
  mode = "standard",
  onBack,
  focusTitle,
  containerSize = "spacious",
}: CustomerLayoutProps): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isMenu = location.pathname.startsWith("/menu");
  const isOrders = location.pathname.startsWith("/orders");
  const seated = isSeated ?? Boolean(tableBadgeText);
  const { cart } = useRestaurant();

  const cartQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  const headerCls =
    "sticky top-0 z-40 w-full border-b bg-background/95 " +
    "backdrop-blur-lg shadow-xs";

  let widthCls = "max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8";
  if (containerSize === "medium") {
    widthCls = "max-w-4xl mx-auto w-full px-4 sm:px-6";
  } else if (containerSize === "wide") {
    widthCls = "w-full px-4 sm:px-6 lg:px-8 xl:px-10";
  }

  if (mode === "table-focus") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className={headerCls}>
          <div
            className={
              `${widthCls} flex items-center justify-between ` +
              "h-16 sm:h-18"
            }
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack ?? (() => navigate("/menu"))}
                className={
                  "size-9 rounded-xl border border-border/80 bg-background " +
                  "flex items-center justify-center text-foreground " +
                  "hover:bg-muted active:scale-95 transition-all shadow-xs"
                }
                aria-label="Quay lại thực đơn"
              >
                <ArrowLeft className="size-4" />
              </button>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight">
                    {focusTitle ?? "Đơn hàng của bàn"}
                  </h2>
                  {tableBadgeText ? (
                    <span
                      className={
                        "px-2 py-0.5 rounded-md bg-secondary " +
                        "text-secondary-foreground text-xs font-semibold"
                      }
                    >
                      {tableBadgeText}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <UserProfileMenu />
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    );
  }

  const brandBtnCls = "flex items-center gap-2.5 sm:gap-3 text-left group";
  const actionsCls = "flex items-center gap-2 sm:gap-3";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className={headerCls}>
        <div
          className={
            `${widthCls} flex items-center justify-between ` +
            "h-16 sm:h-18 gap-2 sm:gap-4"
          }
        >
          {/* Left: Brand Identity & Table Context */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={
                seated
                  ? () => {
                      if (!isMenu) {
                        navigate("/menu");
                      } else {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }
                  : () => navigate("/")
              }
              className={brandBtnCls}
            >
              <div
                className={
                  "flex size-9 sm:size-10 items-center justify-center " +
                  "rounded-xl bg-orange-500/15 text-orange-600 shadow-xs " +
                  "group-hover:scale-105 transition-transform shrink-0"
                }
              >
                <Flame className="size-5 sm:size-6" />
              </div>
              <div className="flex flex-col min-w-0">
                <span
                  className={
                    "text-base sm:text-lg font-black tracking-tight " +
                    "leading-none text-foreground truncate"
                  }
                >
                  Lẩu À la carte
                </span>
                <span
                  className={
                    "text-[11px] text-muted-foreground font-medium " +
                    "hidden lg:inline leading-tight mt-0.5"
                  }
                >
                  Hệ thống Đặt món & Vận hành
                </span>
              </div>
            </button>

            {tableBadgeText ? (
              <Badge
                variant="secondary"
                className={
                  "hidden sm:inline-flex px-2.5 py-1 text-xs font-semibold " +
                  "border border-border/70 shrink-0"
                }
              >
                {tableBadgeText}
              </Badge>
            ) : null}
          </div>

          {/* Center / Navigation Pill */}
          <nav
            aria-label={
              seated
                ? "Điều hướng thực đơn và đơn bàn"
                : "Điều hướng trang chủ và thực đơn"
            }
            className={
              "flex items-center p-1 bg-muted/60 rounded-xl " +
              "border border-border/60 shadow-xs shrink-0"
            }
          >
            {seated ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/menu")}
                  className={
                    "px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm " +
                    "font-bold transition-all " +
                    (isMenu
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground " +
                        "hover:bg-muted/80")
                  }
                >
                  Thực đơn
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/orders")}
                  className={
                    "flex items-center gap-1.5 px-3 sm:px-4 py-1.5 " +
                    "rounded-lg text-xs sm:text-sm font-bold transition-all " +
                    (isOrders
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground " +
                        "hover:bg-muted/80")
                  }
                >
                  <ReceiptText className="size-3.5 sm:size-4" />
                  <span>Đơn bàn</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className={
                    "px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm " +
                    "font-bold transition-all " +
                    (isHome
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground " +
                        "hover:bg-muted/80")
                  }
                >
                  Trang chủ
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/menu")}
                  className={
                    "px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm " +
                    "font-bold transition-all " +
                    (isMenu
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground " +
                        "hover:bg-muted/80")
                  }
                >
                  Thực đơn
                </button>
              </>
            )}
          </nav>

          {/* Right: Call Service, Cart Trigger & Profile */}
          <div className={actionsCls}>
            {seated && onCallService ? (
              <button
                type="button"
                onClick={onCallService}
                className={
                  "flex items-center gap-1.5 h-9 sm:h-10 px-2.5 sm:px-3 " +
                  "rounded-xl text-xs sm:text-sm font-bold border " +
                  "border-border/80 bg-background hover:bg-muted text-foreground " +
                  "transition-all shrink-0 active:scale-95 shadow-xs"
                }
                title="Gọi nhân viên phục vụ tại bàn"
                aria-label="Gọi phục vụ"
              >
                <BellRing className="size-4 text-orange-600" />
                <span className="hidden md:inline">Gọi phục vụ</span>
              </button>
            ) : null}

            {seated && onOpenCart ? (
              <button
                type="button"
                onClick={onOpenCart}
                className={
                  "flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-3 " +
                  "sm:px-4 rounded-xl text-xs sm:text-sm font-bold " +
                  "transition-all shrink-0 " +
                  (cartQty > 0
                    ? "bg-orange-500 hover:bg-orange-600 text-white " +
                      "shadow-xs active:scale-95"
                    : "border border-border/80 bg-background hover:bg-muted " +
                      "text-foreground")
                }
              >
                <ShoppingBag className="size-4" />
                <span>Giỏ{cartQty > 0 ? ` (${cartQty})` : ""}</span>
                {cartQty > 0 ? (
                  <span className="font-extrabold ml-0.5 hidden md:inline">
                    {formatVnd(cartTotal)}
                  </span>
                ) : null}
              </button>
            ) : null}

            <UserProfileMenu />
          </div>
        </div>
      </header>
      <main className="flex-1 pb-16">{children}</main>
    </div>
  );
}
