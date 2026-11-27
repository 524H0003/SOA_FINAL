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
import { UserProfileMenu } from "@/components/layout/UserProfileMenu";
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
 * Modern responsive customer dining header & shell inspired by leading QR Order
 * & Pay applications.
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
      <div className="bg-background text-foreground min-h-screen">
        <header className={headerCls}>
          <div
            className={
              `${widthCls} flex items-center justify-between ` + "h-16 sm:h-18"
            }
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack ?? (() => navigate("/menu"))}
                className={
                  "border-border/80 bg-background size-9 rounded-xl border " +
                  "text-foreground flex items-center justify-center " +
                  "hover:bg-muted shadow-xs transition-all active:scale-95"
                }
                aria-label="Quay lại thực đơn"
              >
                <ArrowLeft className="size-4" />
              </button>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-tight sm:text-lg">
                    {focusTitle ?? "Đơn hàng của bàn"}
                  </h2>
                  {tableBadgeText ? (
                    <span
                      className={
                        "bg-secondary rounded-md px-2 py-0.5 " +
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
    <div className="bg-background text-foreground min-h-screen">
      <header className={headerCls}>
        <div
          className={
            `${widthCls} flex items-center justify-between ` +
            "h-16 gap-2 sm:h-18 sm:gap-4"
          }
        >
          {/* Left: Brand Identity & Table Context */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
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
                  "flex size-9 items-center justify-center sm:size-10 " +
                  "rounded-xl bg-orange-500/15 text-orange-600 shadow-xs " +
                  "shrink-0 transition-transform group-hover:scale-105"
                }
              >
                <Flame className="size-5 sm:size-6" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span
                  className={
                    "text-base font-black tracking-tight sm:text-lg " +
                    "text-foreground truncate leading-none"
                  }
                >
                  Lẩu À la carte
                </span>
                <span
                  className={
                    "text-muted-foreground text-[11px] font-medium " +
                    "mt-0.5 hidden leading-tight lg:inline"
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
                  "hidden px-2.5 py-1 text-xs font-semibold sm:inline-flex " +
                  "border-border/70 shrink-0 border"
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
              "bg-muted/60 flex items-center rounded-xl p-1 " +
              "border-border/60 shrink-0 border shadow-xs"
            }
          >
            {seated ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/menu")}
                  className={
                    "rounded-lg px-3 py-1.5 text-xs sm:px-4 sm:text-sm " +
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
                    "flex items-center gap-1.5 px-3 py-1.5 sm:px-4 " +
                    "rounded-lg text-xs font-bold transition-all sm:text-sm " +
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
                    "rounded-lg px-3 py-1.5 text-xs sm:px-4 sm:text-sm " +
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
                    "rounded-lg px-3 py-1.5 text-xs sm:px-4 sm:text-sm " +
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
                  "flex h-9 items-center gap-1.5 px-2.5 sm:h-10 sm:px-3 " +
                  "rounded-xl border text-xs font-bold sm:text-sm " +
                  "border-border/80 bg-background hover:bg-muted text-foreground " +
                  "shrink-0 shadow-xs transition-all active:scale-95"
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
                  "flex h-9 items-center gap-1.5 px-3 sm:h-10 sm:gap-2 " +
                  "rounded-xl text-xs font-bold sm:px-4 sm:text-sm " +
                  "shrink-0 transition-all " +
                  (cartQty > 0
                    ? "bg-orange-500 text-white hover:bg-orange-600 " +
                      "shadow-xs active:scale-95"
                    : "border-border/80 bg-background hover:bg-muted border " +
                      "text-foreground")
                }
              >
                <ShoppingBag className="size-4" />
                <span>Giỏ{cartQty > 0 ? ` (${cartQty})` : ""}</span>
                {cartQty > 0 ? (
                  <span className="ml-0.5 hidden font-extrabold md:inline">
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
