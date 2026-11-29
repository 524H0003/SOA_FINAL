import { AlertCircle, Check, Info } from "lucide-react";
import { useEffect, useState } from "react";

/** Visual severity type for compact pill notifications. */
export type ToastKind = "success" | "error" | "info";

/** Internal notification record displayed by AppToaster. */
interface ToastEntry {
  /** Monotonic identifier for replacement and timeout tracking. */
  readonly id: number;
  /** Visual severity determining circular badge icon. */
  readonly kind: ToastKind;
  /** Concise single-line Vietnamese notification message. */
  readonly message: string;
}

/** Listener callback notified when active pill toast updates. */
type ToastListener = (entry: ToastEntry | null) => void;

/**
 * OOP toast dispatcher inspired by Koin_Final floating pill notifications.
 * Enforces concise "Show, Don't Tell" feedback across cross-service events.
 */
class ToastManager {
  private readonly listeners: Set<ToastListener> = new Set<ToastListener>();
  private timerId: number | null = null;
  private sequence: number = 0;

  /** Registers a UI subscriber and returns an unsubscribe cleanup callback. */
  public subscribe(listener: ToastListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Displays a crisp success pill toast. */
  public success(message: string): void {
    this.show("success", message);
  }

  /** Displays a crisp error pill toast. */
  public error(message: string): void {
    this.show("error", message);
  }

  /** Displays an informational pill toast. */
  public info(message: string): void {
    this.show("info", message);
  }

  /** Clears the active pill toast immediately. */
  public dismiss(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    for (const cb of this.listeners) {
      cb(null);
    }
  }

  /** Emits a toast entry and schedules automatic dismissal after 2.6 seconds. */
  private show(kind: ToastKind, message: string): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
    }
    this.sequence += 1;
    const entry: ToastEntry = { id: this.sequence, kind, message };
    for (const cb of this.listeners) {
      cb(entry);
    }
    this.timerId = window.setTimeout(() => {
      this.dismiss();
    }, 2600);
  }
}

/** Global toast dispatcher instance for pages and layout controls. */
export const toast = new ToastManager();

/** Renders a slim floating pill toast centered near top edge of viewport. */
export function AppToaster(): React.JSX.Element | null {
  const [entry, setEntry] = useState<ToastEntry | null>(null);

  useEffect(() => {
    return toast.subscribe(setEntry);
  }, []);

  if (!entry) {
    return null;
  }

  const pillContainerClass =
    "fixed top-4 left-1/2 z-[100] flex w-fit max-w-[92vw] -translate-x-1/2 " +
    "cursor-pointer items-center gap-2.5 rounded-full bg-foreground py-2 pr-4 " +
    "pl-2.5 text-background shadow-lg ring-1 ring-border/20 " +
    "animate-in fade-in-0 slide-in-from-top-2 duration-150";

  const iconBadgeClass =
    "flex size-5 shrink-0 items-center justify-center rounded-full " +
    "bg-background text-foreground";

  const textClass = "truncate text-xs font-semibold tracking-tight";

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => toast.dismiss()}
      className={pillContainerClass}
    >
      <span className={iconBadgeClass}>
        {entry.kind === "success" && <Check className="size-3" />}
        {entry.kind === "error" && <AlertCircle className="size-3" />}
        {entry.kind === "info" && <Info className="size-3" />}
      </span>
      <span className={textClass}>{entry.message}</span>
    </div>
  );
}
