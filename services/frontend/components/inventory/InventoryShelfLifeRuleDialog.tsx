import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui";
import {
  CenteredFormDialog,
  FormFieldError,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";

/** Props for the shelf-life rule editing modal. */
interface InventoryShelfLifeRuleDialogProps {
  /** Currently open ingredient for rule editing, or null. */
  readonly ruleModalIng: Ingredient | null;
  /** Rule modal open setter. */
  readonly setRuleModalIng: (ing: Ingredient | null) => void;
  /** Hours input value. */
  readonly ruleHoursInput: string;
  /** Hours input setter. */
  readonly setRuleHoursInput: (v: string) => void;
  /** Primary expiry date input value. */
  readonly ruleExpiryInput: string;
  /** Primary expiry date input setter. */
  readonly setRuleExpiryInput: (v: string) => void;
  /** Validation error message. */
  readonly ruleError: string;
  /** Validation error setter. */
  readonly setRuleError: (v: string) => void;
  /** Save handler. */
  readonly onSaveRule: () => void;
}

/** Renders Admin modal to edit post-open hours and primary expiry date. */
export function InventoryShelfLifeRuleDialog({
  ruleModalIng,
  setRuleModalIng,
  ruleHoursInput,
  setRuleHoursInput,
  ruleExpiryInput,
  setRuleExpiryInput,
  ruleError,
  setRuleError,
  onSaveRule,
}: InventoryShelfLifeRuleDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={ruleModalIng !== null}
      onOpenChange={(open) => {
        if (!open) {
          setRuleModalIng(null);
        }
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
            onChange={(e) => setRuleExpiryInput(e.target.value)}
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
            onChange={(e) => {
              setRuleHoursInput(e.target.value);
              setRuleError("");
            }}
          />
          <FormFieldError message={ruleError || undefined} />
        </Stack>
      </Stack>
    </CenteredFormDialog>
  );
}
