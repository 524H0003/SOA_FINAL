import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui";
import {
  CenteredFormDialog,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Ingredient } from "@/src/types/restaurant";

/** Props for the prep template create/edit modal. */
interface InventoryShelfLifePrepDialogProps {
  /** Prep modal open state. */
  readonly prepModalOpen: boolean;
  /** Prep modal open setter. */
  readonly setPrepModalOpen: (open: boolean) => void;
  /** Currently editing prep template ID, or null for create. */
  readonly editingPrepId: string | null;
  /** Prep name input. */
  readonly prepName: string;
  /** Prep name setter. */
  readonly setPrepName: (v: string) => void;
  /** Source ingredient ID. */
  readonly prepSourceId: string;
  /** Source ingredient ID setter. */
  readonly setPrepSourceId: (v: string) => void;
  /** Prep unit input. */
  readonly prepUnit: string;
  /** Prep unit setter. */
  readonly setPrepUnit: (v: string) => void;
  /** Prep shelf life hours input. */
  readonly prepHours: string;
  /** Prep shelf life hours setter. */
  readonly setPrepHours: (v: string) => void;
  /** Validation errors map. */
  readonly prepErrors: ReadonlyMap<string, string>;
  /** Validation errors setter. */
  readonly setPrepErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** Available ingredients for source selection. */
  readonly branchIngredients: readonly Ingredient[];
  /** Save handler. */
  readonly onSavePrepTemplate: () => void;
}

/** Renders Admin modal to create or edit a standardized prep batch template. */
export function InventoryShelfLifePrepDialog({
  prepModalOpen,
  setPrepModalOpen,
  editingPrepId,
  prepName,
  setPrepName,
  prepSourceId,
  setPrepSourceId,
  prepUnit,
  setPrepUnit,
  prepHours,
  setPrepHours,
  prepErrors,
  setPrepErrors,
  branchIngredients,
  onSavePrepTemplate,
}: InventoryShelfLifePrepDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={prepModalOpen}
      onOpenChange={setPrepModalOpen}
      title={
        editingPrepId
          ? "Cập nhật chuẩn Bán thành phẩm (BTP)"
          : "Ban hành chuẩn Bán thành phẩm (BTP)"
      }
      description="Thiết lập công thức sơ chế sẵn & hạn dùng tối đa cho Bếp."
      footer={<Button onClick={onSavePrepTemplate}>Lưu chuẩn BTP</Button>}
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Label htmlFor="prep-name">Tên bán thành phẩm</Label>
          <Input
            id="prep-name"
            placeholder="Nhập tên mẻ sơ chế..."
            aria-invalid={prepErrors.has("name")}
            value={prepName}
            onChange={(e) => {
              setPrepName(e.target.value);
              setPrepErrors((p) => {
                const n = new Map(p);
                n.delete("name");
                return n;
              });
            }}
          />
          <FormFieldError message={prepErrors.get("name")} />
        </Stack>
        <Stack gap="xs">
          <Label>Nguyên liệu gốc cấu thành</Label>
          <FullWidthSelectBox>
            <Select
              value={prepSourceId}
              onValueChange={(val) => {
                if (val !== null) {
                  setPrepSourceId(val);
                }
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
              onChange={(e) => setPrepUnit(e.target.value)}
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
              onChange={(e) => {
                setPrepHours(e.target.value);
                setPrepErrors((p) => {
                  const n = new Map(p);
                  n.delete("hours");
                  return n;
                });
              }}
            />
            <FormFieldError message={prepErrors.get("hours")} />
          </Stack>
        </FormTwoColGrid>
      </Stack>
    </CenteredFormDialog>
  );
}
