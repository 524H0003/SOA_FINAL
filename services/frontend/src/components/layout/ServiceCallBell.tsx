import { BellRing, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatTimeShort, hasBitPermission } from "@/src/utils/formatters";

/**
 * Header notification bell surfacing pending table service & cash calls for
 * branch floor staff and branch managers (excluding system admin).
 */
export function ServiceCallBell(): React.JSX.Element | null {
  const { state, currentUser, refreshState } = useRestaurant();
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const canHandleCalls =
    currentUser.role !== "ADMIN" &&
    hasBitPermission(currentUser.bitmask, PERMISSIONS.PAYMENT_MAN);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handlePointerDown = (ev: MouseEvent) => {
      const target = ev.target;
      if (
        containerRef.current &&
        target instanceof Node &&
        !containerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  if (!canHandleCalls) {
    return null;
  }

  const pendingCalls = state.serviceCalls.filter(
    (c) => c.branchId === state.activeBranchId && !c.resolved,
  );

  /** Marks a table call handled and refreshes shared state. */
  function handleResolveCall(callId: string): void {
    restaurantService.resolveServiceCall(callId);
    refreshState();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Thông báo gọi phục vụ tại bàn"
        className={
          "border-border/80 relative size-9 rounded-xl border sm:size-10 " +
          "bg-background hover:bg-muted flex items-center justify-center " +
          "text-foreground cursor-pointer transition-colors"
        }
      >
        <BellRing className="size-4 sm:size-4.5" />
        {pendingCalls.length > 0 ? (
          <span
            className={
              "absolute -top-1.5 -right-1.5 h-5 min-w-5 rounded-full px-1 " +
              "bg-destructive flex text-[11px] font-bold text-white " +
              "items-center justify-center shadow-xs"
            }
          >
            {pendingCalls.length}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className={
            "absolute right-0 mt-2 w-80 rounded-2xl border sm:w-96 " +
            "border-border bg-popover text-popover-foreground z-50 shadow-lg " +
            "overflow-hidden"
          }
        >
          <div
            className={
              "border-border/70 flex items-center border-b px-4 py-3 " +
              "justify-between"
            }
          >
            <strong className="text-sm font-bold">
              Yêu cầu phục vụ ({pendingCalls.length})
            </strong>
          </div>

          <div className="divide-border/50 max-h-80 divide-y overflow-y-auto">
            {pendingCalls.length === 0 ? (
              <p className="text-muted-foreground px-4 py-6 text-center text-xs">
                Hiện không có yêu cầu gọi bàn nào.
              </p>
            ) : (
              pendingCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <strong className="text-foreground text-sm font-bold">
                        Bàn {call.tableNumber}
                      </strong>
                      <span className="text-muted-foreground text-[11px]">
                        {formatTimeShort(call.createdAt)}
                      </span>
                    </div>
                    <span className="text-muted-foreground text-xs break-words">
                      {call.requestType}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => handleResolveCall(call.id)}
                  >
                    <Check className="size-3.5" />
                    <span>Đã hỗ trợ</span>
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
