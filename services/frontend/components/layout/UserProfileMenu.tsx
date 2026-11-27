import {
  ChevronRight,
  Flame,
  LayoutDashboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { getRoleLabel } from "@/src/utils/formatters";

/** Extracts 2-letter uppercase initials from full display name. */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    const first = parts[0]?.charAt(0) ?? "";
    const last = parts[parts.length - 1]?.charAt(0) ?? "";
    return `${first}${last}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Modern circular user profile trigger & floating menu dropdown inspired by
 * top-tier enterprise platforms (Google, Apple, Linear, Toast POS).
 */
export function UserProfileMenu(): React.JSX.Element {
  const navigate = useNavigate();
  const { state, currentUser, switchDemoRole, theme, toggleTheme } =
    useRestaurant();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isCustomer = currentUser.role === "CUSTOMER";
  const branch = state.branches.find((b) => b.id === state.activeBranchId);
  const initials = isCustomer ? "KH" : getInitials(currentUser.fullName);

  // Close when clicking outside
  useEffect(() => {
    /** Closes menu when user clicks outside component boundary. */
    function handleClickOutside(event: MouseEvent): void {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    /** Closes menu upon pressing Escape key. */
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  /** Logs staff out of active shift and redirects to login portal. */
  function handleLogout(): void {
    switchDemoRole("CUSTOMER");
    setIsOpen(false);
    navigate("/login");
    toast.info("Đã kết thúc ca làm việc và đăng xuất thành công");
  }

  const triggerCls =
    "relative flex size-11 sm:size-12 items-center justify-center " +
    "rounded-full border-2 border-border/80 bg-muted/60 text-foreground " +
    "font-bold text-sm sm:text-base transition-all hover:bg-muted " +
    "hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/30 " +
    "outline-none cursor-pointer shadow-xs select-none active:scale-95";

  const dropdownCls =
    "absolute right-0 top-full mt-2.5 z-50 w-76 sm:w-84 " +
    "rounded-3xl border border-border bg-popover p-2 text-popover-foreground " +
    "shadow-2xl ring-1 ring-foreground/5 backdrop-blur-xl animate-in " +
    "fade-in-0 zoom-in-95 duration-150";

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      {/* Circular Profile Avatar Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={triggerCls}
        aria-label="Mở menu tài khoản cá nhân"
        aria-expanded={isOpen}
      >
        {isCustomer ? (
          <User className="text-muted-foreground size-5" />
        ) : (
          <span className="text-primary font-extrabold tracking-tight">
            {initials}
          </span>
        )}

        {/* Live operational online badge dot (active staff on shift) */}
        {!isCustomer ? (
          <span
            className={
              "absolute right-0 bottom-0 size-3 rounded-full border-2 " +
              "border-background bg-emerald-500"
            }
          />
        ) : null}
      </button>

      {/* Modern Popover Dropdown Menu */}
      {isOpen ? (
        <div className={dropdownCls}>
          {/* Header Card: User Information */}
          <div className="bg-muted/50 mb-1.5 flex items-center gap-3 rounded-2xl p-3">
            <div
              className={
                "flex size-12 shrink-0 items-center justify-center " +
                "bg-primary/10 text-primary rounded-full border text-lg font-black"
              }
            >
              {isCustomer ? (
                <Flame className="size-6 text-orange-600" />
              ) : (
                initials
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-bold sm:text-base">
                {currentUser.fullName}
              </span>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Badge
                  variant={isCustomer ? "secondary" : "default"}
                  className="px-2 py-0.5 text-[11px] font-semibold"
                >
                  {getRoleLabel(currentUser.role)}
                </Badge>
                <span className="text-muted-foreground truncate text-xs">
                  {branch?.name ?? "Quận 1"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Navigation based on Role */}
          {!isCustomer ? (
            <div className="py-1">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate("/dashboard");
                }}
                className={
                  "flex w-full items-center justify-between rounded-xl px-3 " +
                  "hover:bg-accent py-2 text-sm font-medium transition-colors"
                }
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="text-primary size-4" />
                  <span>Bàn Vận hành Nhà hàng</span>
                </span>
                <ChevronRight className="text-muted-foreground size-4" />
              </button>
            </div>
          ) : null}

          <div className="bg-border my-1.5 h-px" />

          {/* Theme & Utility Settings */}
          <button
            type="button"
            onClick={toggleTheme}
            className={
              "flex w-full items-center justify-between rounded-xl px-3 " +
              "hover:bg-accent py-2 text-sm font-medium transition-colors"
            }
          >
            <span className="flex items-center gap-2.5">
              {theme === "dark" ? (
                <Sun className="size-4 text-amber-500" />
              ) : (
                <Moon className="size-4 text-indigo-500" />
              )}
              <span>
                {theme === "dark"
                  ? "Chuyển Giao diện Sáng"
                  : "Chuyển Giao diện Tối"}
              </span>
            </span>
            <Badge variant="outline" className="text-[10px]">
              {theme === "dark" ? "Dark" : "Light"}
            </Badge>
          </button>

          <div className="bg-border my-1.5 h-px" />

          {/* Bottom Action: Logout or Staff Login */}
          {!isCustomer ? (
            <button
              type="button"
              onClick={handleLogout}
              className={
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 " +
                "text-destructive hover:bg-destructive/10 text-sm font-semibold " +
                "transition-colors"
              }
            >
              <LogOut className="size-4" />
              <span>Đăng xuất ca trực</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate("/login");
              }}
              className={
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 " +
                "text-primary hover:bg-primary/10 text-sm font-semibold " +
                "transition-colors"
              }
            >
              <ShieldCheck className="size-4" />
              <span>Đăng nhập Cổng Nhân viên</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
