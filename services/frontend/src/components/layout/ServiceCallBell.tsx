import { BellRing, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatTimeShort, hasBitPermission } from "@/src/utils/formatters";

/**
 * Header notification bell surfacing pending table service & cash calls
 * for branch floor staff and branch managers (excluding system admin).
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
          "relative size-9 sm:size-10 rounded-xl border border-border/80 " +
          "bg-background hover:bg-muted flex items-center justify-center " +
          "text-foreground transition-colors cursor-pointer"
        }
      >
        <BellRing className="size-4 sm:size-4.5" />
        {pendingCalls.length > 0 ? (
          <span
            className={
              "absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full " +
              "bg-destructive text-white text-[11px] font-bold flex " +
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
            "absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border " +
            "border-border bg-popover text-popover-foreground shadow-lg z-50 " +
            "overflow-hidden"
          }
        >
          <div
            className={
              "px-4 py-3 border-b border-border/70 flex items-center " +
              "justify-between"
            }
          >
            <strong className="text-sm font-bold">
              Yêu cầu phục vụ ({pendingCalls.length})
            </strong>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
            {pendingCalls.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                Hiện không có yêu cầu gọi bàn nào.
              </p>
            ) : (
              pendingCalls.map((call) => (
                <div
                  key={call.id}
                  className="px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-bold text-foreground">
                        Bàn {call.tableNumber}
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        {formatTimeShort(call.createdAt)}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground break-words">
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
