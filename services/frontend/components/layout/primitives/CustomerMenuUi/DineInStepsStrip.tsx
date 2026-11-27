import { CheckCircle, Clock, Utensils } from "lucide-react";

/** Three-step dine-in flow guide strip. */
export function DineInStepsStrip({
  currentStep = 1,
}: {
  /** Active step index (1-3). */
  readonly currentStep?: number;
} = {}): React.JSX.Element {
  const steps = [
    {
      number: 1,
      icon: Utensils,
      title: "Chọn món",
      desc: "Duyệt thực đơn, chọn món & tùy chỉnh",
    },
    {
      number: 2,
      icon: Clock,
      title: "Đặt bàn / Gọi món",
      desc: "Gửi đơn lên bếp, theo dõi trạng thái",
    },
    {
      number: 3,
      icon: CheckCircle,
      title: "Thưởng thức & Thanh toán",
      desc: "Nhận món, dùng bữa, thanh toán tại bàn",
    },
  ] as const;

  return (
    <div
      className="flex flex-col gap-4 sm:flex-row"
      role="list"
      aria-label="Các bước trải nghiệm dùng bữa tại bàn"
    >
      {steps.map((step, idx) => {
        const isActive = currentStep >= step.number;
        const isCompleted = currentStep > step.number;
        const Icon = step.icon;

        return (
          <div
            key={step.number}
            className={
              "flex flex-1 flex-col items-center gap-3 text-center " +
              "relative before:hidden sm:before:block " +
              (idx < steps.length - 1
                ? "before:absolute before:top-[24px] before:left-1/2 " +
                  "before:bg-border/80 before:h-0.5 before:w-full " +
                  "before:z-0"
                : "")
            }
            role="listitem"
          >
            <div
              className={
                "relative flex size-12 items-center rounded-full border-2 " +
                "z-10 justify-center transition-all sm:size-14 " +
                (isCompleted
                  ? "bg-primary border-primary text-primary-foreground"
                  : isActive
                    ? "bg-primary/10 border-primary text-primary " +
                      "ring-primary/20 ring-2"
                    : "bg-background border-border/80 text-muted-foreground")
              }
            >
              {isCompleted ? (
                <CheckCircle className="size-5 shrink-0" aria-hidden="true" />
              ) : (
                <Icon className="size-5 shrink-0" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col items-center gap-0.5 text-sm sm:text-base">
              <h3
                className={
                  "font-semibold " +
                  (isActive || isCompleted
                    ? "text-foreground"
                    : "text-muted-foreground")
                }
              >
                Bước {step.number}: {step.title}
              </h3>
              <p
                className={
                  "text-xs " +
                  (isActive || isCompleted
                    ? "text-muted-foreground/80"
                    : "text-muted-foreground/50")
                }
              >
                {step.desc}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
