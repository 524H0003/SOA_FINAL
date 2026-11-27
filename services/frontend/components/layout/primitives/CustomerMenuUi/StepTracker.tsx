import { Check, X } from "lucide-react";
import type { OrderStatus } from "@/src/types/restaurant";

/** Single workflow step metadata rendered inside StepTracker. */
interface TrackerStep {
  /** 1-based step index. */
  readonly index: number;
  /** Concise Vietnamese stage title. */
  readonly label: string;
}

/** Four-step visual order tracker matching customer & kitchen lifecycle. */
export function StepTracker({
  status,
}: {
  /** Current order status in workflow. */
  readonly status: OrderStatus;
}): React.JSX.Element {
  if (status === "CANCELLED") {
    const cancelCls =
      "flex items-center gap-2 rounded-xl border bg-muted/40 " +
      "px-3 py-2 text-xs text-muted-foreground";
    return (
      <div className={cancelCls}>
        <X className="size-3.5" />
        <span>Đơn hàng này đã được hủy và hoàn nguyên liệu giữ chỗ.</span>
      </div>
    );
  }

  const stepIndex =
    status === "PENDING_KITCHEN"
      ? 1
      : status === "PREPARING"
        ? 2
        : status === "SERVED"
          ? 3
          : 4;

  const steps: readonly TrackerStep[] = [
    { index: 1, label: "Đã gửi bếp" },
    { index: 2, label: "Bếp đang làm" },
    { index: 3, label: "Đã xuất món" },
    { index: 4, label: "Hoàn tất" },
  ];

  const progressWidth =
    stepIndex === 1
      ? "0%"
      : stepIndex === 2
        ? "25%"
        : stepIndex === 3
          ? "50%"
          : "75%";

  return (
    <div className="w-full px-1 py-2 sm:px-2">
      <div className="relative grid grid-cols-4 items-start">
        {/* Continuous horizontal background line connecting centers of 4 nodes */}
        <div
          className={
            "absolute top-4 right-[12.5%] left-[12.5%] h-1 " +
            "bg-muted/80 -translate-y-1/2 rounded-full"
          }
        />

        {/* Dynamic active green fill progress line */}
        <div
          className={
            "absolute top-4 left-[12.5%] h-1 -translate-y-1/2 " +
            "rounded-full bg-emerald-500 transition-all duration-300"
          }
          style={{ width: progressWidth }}
        />

        {steps.map((step) => {
          const isPassedOrActive = stepIndex >= step.index;
          const isCurrent = stepIndex === step.index;

          return (
            <div
              key={step.index}
              className="relative z-10 flex flex-col items-center gap-1.5"
            >
              <div
                className={
                  "flex size-8 items-center justify-center rounded-full " +
                  "ring-card ring-4 transition-all " +
                  (isPassedOrActive
                    ? "bg-emerald-500 font-bold text-white shadow-xs"
                    : "bg-muted text-muted-foreground/60 border-border/80 border")
                }
              >
                {isPassedOrActive ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : (
                  <span className="bg-muted-foreground/40 size-2 rounded-full" />
                )}
              </div>

              <span
                className={
                  "text-center text-[11px] transition-colors sm:text-xs " +
                  "whitespace-nowrap " +
                  (isCurrent
                    ? "text-foreground font-bold"
                    : isPassedOrActive
                      ? "font-semibold text-emerald-700 dark:text-emerald-400"
                      : "text-muted-foreground/70")
                }
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
