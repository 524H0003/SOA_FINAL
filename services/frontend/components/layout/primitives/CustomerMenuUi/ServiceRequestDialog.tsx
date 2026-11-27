import { useState } from "react";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SERVICE_CALL_PRESETS = [
  { label: "Châm thêm nước dùng / nước lẩu", icon: "🍲" },
  { label: "Thêm đá lạnh & nước lọc", icon: "🧊" },
  { label: "Lấy thêm chén, đĩa, đũa muỗng", icon: "🥢" },
  { label: "Thêm khăn lạnh & giấy ăn", icon: "🧻" },
  { label: "Hỗ trợ chỉnh nhiệt độ bếp lẩu", icon: "⚡" },
  { label: "Yêu cầu thanh toán tiền mặt tại bàn", icon: "💵" },
] as const;

/** Modal dialog allowing seated diners to quickly summon staff for assistance. */
export function ServiceRequestDialog({
  open,
  onOpenChange,
  tableNumber,
  onSubmit,
}: {
  /** Modal open visibility state. */
  readonly open: boolean;
  /** Modal visibility change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Seated dining table number string. */
  readonly tableNumber: string;
  /** Service request submission callback. */
  readonly onSubmit: (requestType: string) => void;
}): React.JSX.Element {
  const [selectedPreset, setSelectedPreset] = useState<string>(
    SERVICE_CALL_PRESETS[0].label,
  );
  const [customNote, setCustomNote] = useState<string>("");

  /** Submits the selected service call and closes modal. */
  function handleSend(): void {
    const note = customNote.trim();
    const finalRequest =
      note.length > 0 ? `${selectedPreset} (${note})` : selectedPreset;
    onSubmit(finalRequest);
    setCustomNote("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gọi nhân viên phục vụ — Bàn {tableNumber}</DialogTitle>
          <DialogDescription>
            Chọn yêu cầu cần hỗ trợ nhanh, đội ngũ phục vụ sẽ đến bàn của quý
            khách ngay lập tức.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SERVICE_CALL_PRESETS.map((item) => {
              const isSelected = selectedPreset === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedPreset(item.label)}
                  className={
                    "flex items-center gap-2.5 rounded-xl border p-3 text-left " +
                    "text-xs font-semibold transition-all sm:text-sm " +
                    (isSelected
                      ? "border-primary bg-primary/10 text-primary " +
                        "ring-primary/20 shadow-xs ring-2"
                      : "border-border/80 bg-background hover:bg-muted text-foreground")
                  }
                >
                  <span className="shrink-0 text-base">{item.icon}</span>
                  <span className="leading-tight">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-1 flex flex-col gap-1.5">
            <label
              htmlFor="custom-service-note"
              className="text-muted-foreground text-xs font-semibold"
            >
              Ghi chú thêm cho nhân viên (tùy chọn):
            </label>
            <input
              id="custom-service-note"
              type="text"
              placeholder="Nhập yêu cầu cụ thể cho nhân viên..."
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              className={
                "border-border/80 bg-background h-10 rounded-xl border px-3 " +
                "text-foreground text-xs focus:ring-2 focus:outline-none sm:text-sm " +
                "focus:ring-primary/30"
              }
            />
          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleSend}>Gửi yêu cầu phục vụ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
