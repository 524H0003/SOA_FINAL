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
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";

/** Props for Shelf-Life governance & prep template modals. */
export interface InventoryShelfLifeDialogsProps {
  readonly ruleModalIng: Ingredient | null;
  readonly onCloseRuleModal: () => void;
  readonly ruleExpiryInput: string;
  readonly onRuleExpiryChange: (val: string) => void;
  readonly ruleHoursInput: string;
  readonly onRuleHoursChange: (val: string) => void;
  readonly ruleError: string;
  readonly onSaveRule: () => void;
  readonly prepModalOpen: boolean;
  readonly onPrepModalOpenChange: (open: boolean) => void;
  readonly prepEditingId: string | undefined;
  readonly prepName: string;
  readonly onPrepNameChange: (val: string) => void;
  readonly prepSourceId: string;
  readonly onPrepSourceIdChange: (val: string) => void;
  readonly prepUnit: string;
  readonly onPrepUnitChange: (val: string) => void;
  readonly prepHours: string;
  readonly onPrepHoursChange: (val: string) => void;
  readonly prepErrors: ReadonlyMap<string, string>;
  readonly branchIngredients: readonly Ingredient[];
  readonly onSavePrepTemplate: () => void;
}

/** Governance modals for editing raw ingredient shelf-life rules and BTP templates. */
export function InventoryShelfLifeDialogs({
  ruleModalIng,
  onCloseRuleModal,
  ruleExpiryInput,
  onRuleExpiryChange,
  ruleHoursInput,
  onRuleHoursChange,
  ruleError,
  onSaveRule,
  prepModalOpen,
  onPrepModalOpenChange,
  prepEditingId,
  prepName,
  onPrepNameChange,
  prepSourceId,
  onPrepSourceIdChange,
  prepUnit,
  onPrepUnitChange,
  prepHours,
  onPrepHoursChange,
  prepErrors,
  branchIngredients,
  onSavePrepTemplate,
}: InventoryShelfLifeDialogsProps): React.JSX.Element {
  return (
    <>
      <CenteredFormDialog
        open={ruleModalIng !== null}
        onOpenChange={(open) => {
          if (!open) onCloseRuleModal();
        }}
        title={`Quy chuẩn & HSD gốc — ${ruleModalIng?.name ?? ""}`}
        description="Quy định ATTP do HTTT ban hành và hiệu chỉnh HSD gốc NCC khi cần."
        footer={<Button onClick={onSaveRule}>Lưu cấu hình</Button>}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="rule-primary-expiry">HSD gốc bao bì NCC</Label>
            <Input
              id="rule-primary-expiry"
              type="date"
              value={ruleExpiryInput}
              onChange={(e) => onRuleExpiryChange(e.target.value)}
            />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="rule-hours">Số giờ sử dụng sau khi khui bao bì</Label>
            <Input
              id="rule-hours"
              type="number"
              min="1"
              aria-invalid={ruleError.length > 0}
              value={ruleHoursInput}
              onChange={(e) => onRuleHoursChange(e.target.value)}
            />
            <FormFieldError message={ruleError || undefined} />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={prepModalOpen}
        onOpenChange={onPrepModalOpenChange}
        title={prepEditingId ? "Chỉnh sửa chuẩn BTP" : "Thêm chuẩn BTP sơ chế"}
        description="Chuẩn giờ sử dụng tính từ lúc bếp bắt đầu chế biến mẻ BTP."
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
            <Label>Nguyên liệu gốc cấu thành</Label>
            <FullWidthSelectBox>
              <Select
                value={prepSourceId}
                onValueChange={(v) => {
                  if (v) onPrepSourceIdChange(v);
                }}
              >
                <SelectTrigger aria-invalid={prepErrors.has("sourceId")}>
                  <SelectValue>
                    {branchIngredients.find((i) => i.id === prepSourceId)?.name ??
                      "Chọn nguyên liệu gốc..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {branchIngredients.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
            <FormFieldError message={prepErrors.get("sourceId")} />
          </Stack>
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="prep-unit">Đơn vị mẻ</Label>
              <Input
                id="prep-unit"
                placeholder="VD: Nồi, Khay..."
                value={prepUnit}
                onChange={(e) => onPrepUnitChange(e.target.value)}
              />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="prep-hours">Hạn dùng chuẩn (giờ)</Label>
              <Input
                id="prep-hours"
                type="number"
                min="1"
                aria-invalid={prepErrors.has("hours")}
                value={prepHours}
                onChange={(e) => onPrepHoursChange(e.target.value)}
              />
              <FormFieldError message={prepErrors.get("hours")} />
            </Stack>
          </FormTwoColGrid>
        </Stack>
      </CenteredFormDialog>
    </>
  );
}
