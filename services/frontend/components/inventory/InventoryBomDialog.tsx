import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input, Label } from "@/components/ui";
import {
  CenteredFormDialog,
  FormFieldError,
  FullWidthSelectBox,
  Stack,
} from "@/components/layout/LayoutPrimitives";

import { type Ingredient } from "@/src/types/restaurant";
import type { MenuItem } from "@/src/types/restaurant";

/** Props for BOM editing dialog. */
export interface InventoryBomDialogProps {
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** BOM modal open state. */
  readonly bomModalOpen: boolean;
  /** BOM modal open setter. */
  readonly setBomModalOpen: (open: boolean) => void;
  /** Selected BOM dish. */
  readonly bomDish: MenuItem | undefined;
  /** BOM ingredient id. */
  readonly bomIngId: string;
  /** BOM ingredient id setter. */
  readonly setBomIngId: (v: string) => void;
  /** Whether editing an existing BOM row. */
  readonly bomEditingExisting: boolean;
  /** Selected BOM ingredient object. */
  readonly selectedBomIngredient: Ingredient | undefined;
  /** Available ingredients pool for BOM. */
  readonly bomIngredientPool: readonly Ingredient[];
  /** BOM quantity input. */
  readonly bomQty: string;
  /** BOM quantity setter. */
  readonly setBomQty: (v: string) => void;
  /** BOM form errors. */
  readonly bomErrors: ReadonlyMap<string, string>;
  /** BOM errors setter. */
  readonly setBomErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** BOM submit handler. */
  readonly onSaveBomLine: () => void;
}

/** Renders BOM editing modal. */
export function InventoryBomDialog(
  p: InventoryBomDialogProps,
): React.JSX.Element {
  const {
    clearFieldError,
    bomModalOpen,
    setBomModalOpen,
    bomDish,
    bomIngId,
    setBomIngId,
    bomEditingExisting,
    selectedBomIngredient,
    bomIngredientPool,
    bomQty,
    setBomQty,
    bomErrors,
    setBomErrors,
    onSaveBomLine,
  } = p;

  return (
    <CenteredFormDialog
      open={bomModalOpen}
      onOpenChange={setBomModalOpen}
      title={`Cập nhật BOM: ${bomDish?.name ?? ""}`}
      description="Chọn nguyên liệu & tự nhập định lượng tiêu hao chuẩn cho 1 phần bán."
      footer={
        <>
          <Button variant="outline" onClick={() => setBomModalOpen(false)}>
            Hủy
          </Button>
          <Button onClick={onSaveBomLine}>Lưu định mức</Button>
        </>
      }
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Label>Chọn nguyên liệu</Label>
          <FullWidthSelectBox>
            <Select
              value={bomIngId}
              disabled={bomEditingExisting}
              onValueChange={(val) => {
                if (val !== null) {
                  setBomIngId(val);
                  clearFieldError(setBomErrors, "ingId");
                }
              }}
            >
              <SelectTrigger aria-invalid={bomErrors.has("ingId")}>
                <SelectValue>
                  {selectedBomIngredient
                    ? `${selectedBomIngredient.name} (${selectedBomIngredient.unit})`
                    : "Chọn nguyên liệu..."}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {bomIngredientPool.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.name} ({i.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FullWidthSelectBox>
          <FormFieldError message={bomErrors.get("ingId")} />
        </Stack>
        <Stack gap="xs">
          <Label htmlFor="bom-qty">
            Định lượng cho 1 phần{" "}
            {selectedBomIngredient ? `(${selectedBomIngredient.unit})` : ""}
          </Label>
          <Input
            id="bom-qty"
            type="number"
            step="0.05"
            min="0"
            placeholder="Nhập định lượng..."
            aria-invalid={bomErrors.has("qty")}
            value={bomQty}
            onChange={(e) => {
              setBomQty(e.target.value);
              clearFieldError(setBomErrors, "qty");
            }}
          />
          <FormFieldError message={bomErrors.get("qty")} />
        </Stack>
      </Stack>
    </CenteredFormDialog>
  );
}
