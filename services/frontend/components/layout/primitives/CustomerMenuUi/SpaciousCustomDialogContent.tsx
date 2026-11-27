import { DialogContent } from "@/components/ui/dialog";

/** Spacious touch-friendly customization modal dialog content. */
export function SpaciousCustomDialogContent({
  children,
}: {
  /** Modal body elements. */
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <DialogContent
      className={
        "max-h-[92vh] w-full overflow-y-auto sm:max-w-xl " +
        "gap-6 rounded-3xl p-6 sm:p-8"
      }
    >
      {children}
    </DialogContent>
  );
}
