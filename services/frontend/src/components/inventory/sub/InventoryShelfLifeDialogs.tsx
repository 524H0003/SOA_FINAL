import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CenteredFormDialog,
  DatePickerField,
  FormFieldError,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";
import type { ShelfLifeTimeUnit } from "../InventoryShelfLifeSection";

/** Safely gets the label for a time unit, avoiding object injection. */
function getTimeUnitLabel(unit: ShelfLifeTimeUnit): string {
  switch (unit) {
    case "HOUR":
      return "Giờ";
    case "DAY":
      return "Ngày";
    case "MONTH":
      return "Tháng";
    default:
      return "";
  }
}

/** Props for Shelf-Life governance & prep template modals. */
export interface InventoryShelfLifeDialogsProps {
  readonly ruleModalIng: Ingredient | null;
  readonly onCloseRuleModal: () => void;
  readonly ruleExpiryInput: string;
  readonly onRuleExpiryChange: (val: string) => void;
  readonly ruleHoursInput: string;
  readonly onRuleHoursChange: (val: string) => void;
  readonly ruleTimeUnit: ShelfLifeTimeUnit;
  readonly onRuleTimeUnitChange: (unit: ShelfLifeTimeUnit) => void;
  readonly ruleStorageInput: string;
  readonly onRuleStorageChange: (val: string) => void;
  readonly ruleError: string;
  readonly onSaveRule: () => void;
  readonly prepModalOpen: boolean;
  readonly onPrepModalOpenChange: (open: boolean) => void;
  readonly prepEditingId?: string;
  readonly prepName: string;
  readonly onPrepNameChange: (val: string) => void;
  readonly prepHours: string;
  readonly onPrepHoursChange: (val: string) => void;
  readonly prepTimeUnit: ShelfLifeTimeUnit;
  readonly onPrepTimeUnitChange: (unit: ShelfLifeTimeUnit) => void;
  readonly prepStorage: string;
  readonly onPrepStorageChange: (val: string) => void;
  readonly prepErrors: ReadonlyMap<string, string>;
  readonly onSavePrepTemplate: () => void;
}

/** Renders Shelf-Life rule and Prep Template governance modals. */
export function InventoryShelfLifeDialogs({
  ruleModalIng,
  onCloseRuleModal,
  ruleExpiryInput,
  onRuleExpiryChange,
  ruleHoursInput,
  onRuleHoursChange,
  ruleTimeUnit,
  onRuleTimeUnitChange,
  ruleStorageInput,
  onRuleStorageChange,
  ruleError,
  onSaveRule,
  prepModalOpen,
  onPrepModalOpenChange,
  prepEditingId,
  prepName,
  onPrepNameChange,
  prepHours,
  onPrepHoursChange,
  prepTimeUnit,
  onPrepTimeUnitChange,
  prepStorage,
  onPrepStorageChange,
  prepErrors,
  onSavePrepTemplate,
}: InventoryShelfLifeDialogsProps): React.JSX.Element {
  return (
    <>
      <CenteredFormDialog
        open={ruleModalIng !== null}
        onOpenChange={(open) => {
          if (!open) {
            onCloseRuleModal();
          }
        }}
        title={`Hạn sử dụng — ${ruleModalIng?.name ?? ""}`}
        description={
          "Cập nhật hạn sử dụng nhà cung cấp, thời gian dùng sau khi " +
          "mở và nhiệt độ bảo quản."
        }
        footer={<Button onClick={onSaveRule}>Lưu cấu hình</Button>}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label>Hạn sử dụng (NCC)</Label>
            <DatePickerField
              value={ruleExpiryInput}
              placeholder="Chọn hạn sử dụng..."
              onChange={onRuleExpiryChange}
            />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="rule-hours">Thời gian dùng sau khi mở</Label>
            <div className="flex items-center gap-2">
              <Input
                id="rule-hours"
                type="number"
                min="1"
                placeholder="VD: 24, 3..."
                aria-invalid={ruleError.length > 0}
                value={ruleHoursInput}
                onChange={(e) => onRuleHoursChange(e.target.value)}
                className="flex-1"
              />
              <div className="w-28 shrink-0">
                <Select
                  value={ruleTimeUnit}
                  onValueChange={(v) => {
                    if (v === "HOUR" || v === "DAY" || v === "MONTH") {
                      onRuleTimeUnitChange(v);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>{getTimeUnitLabel(ruleTimeUnit)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOUR">Giờ</SelectItem>
                    <SelectItem value="DAY">Ngày</SelectItem>
                    <SelectItem value="MONTH">Tháng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <FormFieldError message={ruleError || undefined} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="rule-storage">Nhiệt độ bảo quản (°C)</Label>
            <Input
              id="rule-storage"
              placeholder="VD: 0-5, -18"
              value={ruleStorageInput}
              onChange={(e) => onRuleStorageChange(e.target.value)}
            />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={prepModalOpen}
        onOpenChange={onPrepModalOpenChange}
        title={prepEditingId ? "Chỉnh sửa chuẩn BTP" : "Thêm chuẩn BTP sơ chế"}
        description="Chuẩn thời gian sử dụng tính từ lúc bếp bắt đầu chế biến mẻ BTP."
        footer={<Button onClick={onSavePrepTemplate}>Lưu chuẩn BTP</Button>}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="prep-name">Tên bán thành phẩm</Label>
            <Input
              id="prep-name"
              placeholder="VD: Nước lẩu Thái pha sẵn (Nồi 10L)"
              aria-invalid={prepErrors.has("name")}
              value={prepName}
              onChange={(e) => onPrepNameChange(e.target.value)}
            />
            <FormFieldError message={prepErrors.get("name")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="prep-hours">Hạn dùng chuẩn</Label>
            <div className="flex items-center gap-2">
              <Input
                id="prep-hours"
                type="number"
                min="1"
                placeholder="VD: 8, 3..."
                aria-invalid={prepErrors.has("hours")}
                value={prepHours}
                onChange={(e) => onPrepHoursChange(e.target.value)}
                className="flex-1"
              />
              <div className="w-28 shrink-0">
                <Select
                  value={prepTimeUnit}
                  onValueChange={(v) => {
                    if (v === "HOUR" || v === "DAY" || v === "MONTH") {
                      onPrepTimeUnitChange(v);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>{getTimeUnitLabel(prepTimeUnit)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOUR">Giờ</SelectItem>
                    <SelectItem value="DAY">Ngày</SelectItem>
                    <SelectItem value="MONTH">Tháng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <FormFieldError message={prepErrors.get("hours")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="prep-storage">Nhiệt độ bảo quản (°C)</Label>
            <Input
              id="prep-storage"
              placeholder="VD: 0-5, -18"
              aria-invalid={prepErrors.has("storage")}
              value={prepStorage}
              onChange={(e) => onPrepStorageChange(e.target.value)}
            />
            <FormFieldError message={prepErrors.get("storage")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>
    </>
  );
}
