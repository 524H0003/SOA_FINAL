import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FieldArrayWithId, UseFormReturn } from "react-hook-form";
import { Controller } from "react-hook-form";
import { z } from "zod";

/** Stock transfer line schema. */
export const transferLineSchema = z.object({
  ingredientId: z.string().min(1, "Nguyên liệu là bắt buộc"),
  lotNo: z.string().min(1, "Số lô là bắt buộc"),
  expiryDate: z.string().min(1, "Ngày hết hạn là bắt buộc"),
  requestedQty: z.number().min(0.001, "Số lượng phải lớn hơn 0"),
  unit: z.string().min(1, "Đơn vị là bắt buộc"),
});

/** Stock transfer form schema. */
export const transferSchema = z.object({
  documentNo: z.string().min(1, "Số chứng từ là bắt buộc"),
  sourceWarehouseId: z.string().min(1, "Kho nguồn là bắt buộc"),
  destWarehouseId: z.string().min(1, "Kho đích là bắt buộc"),
  lines: z.array(transferLineSchema).min(1, "Ít nhất một dòng chuyển kho"),
  notes: z.string().max(500).optional(),
});

/** Inferred form values for stock transfer dialog. */
export type TransferFormValues = z.infer<typeof transferSchema>;

interface WarehouseOption {
  readonly id: string;
  readonly name: string;
}

interface IngredientOption {
  readonly id: string;
  readonly name: string;
  readonly unit: string;
}

/** Create & Complete dialogs for Stock Transfers (MAIN -> ZONE). */
export function InventoryStockTransferDialogs({
  isCreateDialogOpen,
  setIsCreateDialogOpen,
  form,
  onSubmit,
  mainWarehouses,
  zoneWarehouses,
  lineFields,
  appendLine,
  removeLine,
  ingredients,
  isCompleteDialogOpen,
  setIsCompleteDialogOpen,
  selectedTransfer,
  onComplete,
}: {
  readonly isCreateDialogOpen: boolean;
  readonly setIsCreateDialogOpen: (open: boolean) => void;
  readonly form: UseFormReturn<TransferFormValues>;
  readonly onSubmit: (data: TransferFormValues) => Promise<void>;
  readonly mainWarehouses: readonly WarehouseOption[];
  readonly zoneWarehouses: readonly WarehouseOption[];
  readonly lineFields: readonly FieldArrayWithId<TransferFormValues, "lines">[];
  readonly appendLine: (line: TransferFormValues["lines"][number]) => void;
  readonly removeLine: (index: number) => void;
  readonly ingredients: readonly IngredientOption[];
  readonly isCompleteDialogOpen: boolean;
  readonly setIsCompleteDialogOpen: (open: boolean) => void;
  readonly selectedTransfer: {
    readonly id: string;
    readonly documentNo: string;
    readonly status: string;
  } | null;
  readonly onComplete: () => Promise<void>;
}): React.JSX.Element {
  return (
    <>
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tạo chuyển kho mới</DialogTitle>
            <DialogDescription>
              Chuyển nguyên liệu từ kho chính (MAIN) sang kho khu vực Bếp / Bar
              (ZONE).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Controller
              name="documentNo"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Số chứng từ</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ví dụ: ST-001"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="sourceWarehouseId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      Kho nguồn (MAIN)
                    </FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Chọn kho chính" />
                      </SelectTrigger>
                      <SelectContent>
                        {mainWarehouses.map((wh) => (
                          <SelectItem key={wh.id} value={wh.id}>
                            {wh.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="destWarehouseId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      Kho đích (ZONE — Bếp / Bar)
                    </FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Chọn kho Bếp / Bar" />
                      </SelectTrigger>
                      <SelectContent>
                        {zoneWarehouses.map((wh) => (
                          <SelectItem key={wh.id} value={wh.id}>
                            {wh.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FieldLabel>Dòng chuyển kho</FieldLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    appendLine({
                      ingredientId: "",
                      lotNo: "LOT-001",
                      expiryDate: "",
                      requestedQty: 1,
                      unit: "",
                    })
                  }
                >
                  + Thêm dòng
                </Button>
              </div>

              {lineFields.map((line, index) => (
                <div
                  key={line.id}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-end gap-2"
                >
                  <Controller
                    name={`lines.${index}.ingredientId`}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={field.name}>
                          Nguyên liệu
                        </FieldLabel>
                        <Select
                          name={field.name}
                          value={field.value}
                          onValueChange={(val) => {
                            field.onChange(val);
                            const ing = ingredients.find((i) => i.id === val);
                            if (ing) {
                              form.setValue(`lines.${index}.unit`, ing.unit, {
                                shouldValidate: true,
                              });
                            }
                          }}
                        >
                          <SelectTrigger
                            id={field.name}
                            aria-invalid={fieldState.invalid}
                          >
                            <SelectValue placeholder="Chọn nguyên liệu" />
                          </SelectTrigger>
                          <SelectContent>
                            {ingredients.map((ing) => (
                              <SelectItem key={ing.id} value={ing.id}>
                                {ing.name} ({ing.unit})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name={`lines.${index}.lotNo`}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={field.name}>Số lô</FieldLabel>
                        <Input
                          {...field}
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                          placeholder="LOT-001"
                        />
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name={`lines.${index}.expiryDate`}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={field.name}>Hết hạn</FieldLabel>
                        <Input
                          {...field}
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                          type="date"
                        />
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name={`lines.${index}.requestedQty`}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={field.name}>Số lượng</FieldLabel>
                        <Input
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={field.value ?? ""}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const num = raw === "" ? 0 : Number(raw);
                            field.onChange(Number.isFinite(num) ? num : 0);
                          }}
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeLine(index)}
                    disabled={lineFields.length === 1}
                  >
                    ✕
                  </Button>
                </div>
              ))}
            </div>

            <Controller
              name="notes"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Ghi chú (tùy chọn)
                  </FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ghi chú..."
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit">Tạo chuyển kho</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isCompleteDialogOpen}
        onOpenChange={setIsCompleteDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hoàn tất chuyển kho</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn hoàn tất chuyển kho &quot;
              {selectedTransfer?.documentNo}&quot;? Hành động này sẽ trừ kho tại
              MAIN và cộng kho tại ZONE.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCompleteDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button type="button" onClick={onComplete}>
              Xác nhận hoàn tất
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
