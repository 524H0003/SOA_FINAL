import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { z } from "zod";

/** Stock transfer line schema. */
const transferLineSchema = z.object({
  ingredientId: z.string().min(1, "Nguyên liệu là bắt buộc"),
  lotNo: z.string().min(1, "Số lô là bắt buộc"),
  expiryDate: z.string().min(1, "Ngày hết hạn là bắt buộc"),
  requestedQty: z.number().min(0.001, "Số lượng phải lớn hơn 0"),
  unit: z.string().min(1, "Đơn vị là bắt buộc"),
});

/** Stock transfer form schema. */
const transferSchema = z.object({
  documentNo: z.string().min(1, "Số chứng từ là bắt buộc"),
  sourceWarehouseId: z.string().min(1, "Kho nguồn là bắt buộc"),
  destWarehouseId: z.string().min(1, "Kho đích là bắt buộc"),
  lines: z.array(transferLineSchema).min(1, "Ít nhất một dòng chuyển kho"),
  notes: z.string().max(500).optional(),
});

type TransferFormValues = z.infer<typeof transferSchema>;

/** Stock transfer section. */
export function InventoryStockTransferSection({
  warehouses,
  ingredients,
  currentUser,
  onRefresh,
}: {
  readonly warehouses: readonly {
    readonly id: string;
    readonly name: string;
    readonly warehouseType: "MAIN" | "KITCHEN";
    readonly parentWarehouseId: string | null;
    readonly isDefault: boolean;
    readonly storageType: string;
    readonly location?: string | null;
    readonly isActive?: boolean;
  }[];
  readonly ingredients: readonly {
    readonly id: string;
    readonly name: string;
    readonly unit: string;
  }[];
  readonly currentUser: { readonly bitmask: number } | null;
  readonly onRefresh: () => void;
}): React.JSX.Element {
  const hasInventoryMan = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<{
    id: string;
    documentNo: string;
    status: string;
  } | null>(null);

  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      documentNo: "",
      sourceWarehouseId: "",
      destWarehouseId: "",
      lines: [{ ingredientId: "", lotNo: "", expiryDate: "", requestedQty: 0, unit: "" }],
      notes: "",
    },
  });

  const { fields: lineFields, append: appendLine, remove: removeLine } = useFieldArray({
    control: form.control,
    name: "lines",
  });

  const mainWarehouses = warehouses.filter((w) => w.warehouseType === "MAIN");
  const kitchenWarehouses = warehouses.filter((w) => w.warehouseType === "KITCHEN");

  const onSubmit = async (data: TransferFormValues) => {
    if (!hasInventoryMan) {
      toast.error("Bạn không có quyền quản lý chuyển kho");
      return;
    }

    // Validate: source must be MAIN, dest must be KITCHEN
    const source = mainWarehouses.find((w) => w.id === data.sourceWarehouseId);
    const dest = kitchenWarehouses.find((w) => w.id === data.destWarehouseId);

    if (!source) {
      toast.error("Kho nguồn phải là kho chính (MAIN)");
      return;
    }
    if (!dest) {
      toast.error("Kho đích phải là kho bếp (KITCHEN)");
      return;
    }

    const res = await restaurantService.createStockTransfer({
      documentNo: data.documentNo,
      sourceWarehouseId: data.sourceWarehouseId,
      destWarehouseId: data.destWarehouseId,
      lines: data.lines.map((line) => ({
        ingredientId: line.ingredientId,
        lotNo: line.lotNo,
        expiryDate: line.expiryDate,
        requestedQty: line.requestedQty,
        unit: line.unit,
      })),
      notes: data.notes,
    });

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    toast.success(res.message);
    setIsCreateDialogOpen(false);
    form.reset({
      documentNo: "",
      sourceWarehouseId: "",
      destWarehouseId: "",
      lines: [{ ingredientId: "", lotNo: "", expiryDate: "", requestedQty: 0, unit: "" }],
      notes: "",
    });
    onRefresh();
  };

  const handleComplete = async () => {
    if (!selectedTransfer || !hasInventoryMan) {
      return;
    }

    const res = await restaurantService.completeStockTransfer(selectedTransfer.id);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    toast.success(`Đã hoàn tất chuyển kho ${selectedTransfer.documentNo}`);
    setIsCompleteDialogOpen(false);
    setSelectedTransfer(null);
    onRefresh();
  };

  // Mock transfers list - in real implementation, this would come from state
  const transfers = [
    {
      id: "1",
      documentNo: "ST-001",
      sourceWarehouseId: mainWarehouses[0]?.id ?? "",
      destWarehouseId: kitchenWarehouses[0]?.id ?? "",
      status: "DRAFT",
      createdAt: new Date().toISOString(),
      lines: [
        { ingredientId: ingredients[0]?.id ?? "", lotNo: "LOT-001", expiryDate: "2025-12-31", requestedQty: 10, unit: "kg" },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Chuyển kho (MAIN → KITCHEN)</h2>
        {hasInventoryMan && (
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            + Tạo chuyển kho mới
          </Button>
        )}
      </div>

      {/* Transfers List */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-muted-foreground">
          Danh sách chuyển kho
        </h3>
        {transfers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có chuyển kho nào.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số chứng từ</TableHead>
                <TableHead>Kho nguồn</TableHead>
                <TableHead>Kho đích</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.map((transfer) => {
                const source = warehouses.find((w) => w.id === transfer.sourceWarehouseId);
                const dest = warehouses.find((w) => w.id === transfer.destWarehouseId);
                return (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-mono">{transfer.documentNo}</TableCell>
                    <TableCell>{source?.name ?? "N/A"}</TableCell>
                    <TableCell>{dest?.name ?? "N/A"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          transfer.status === "DRAFT"
                            ? "secondary"
                            : transfer.status === "RECEIVED"
                              ? "default"
                              : "outline"
                        }
                      >
                        {transfer.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(transfer.createdAt).toLocaleDateString("vi-VN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {transfer.status === "DRAFT" && hasInventoryMan && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              setSelectedTransfer({
                                id: transfer.id,
                                documentNo: transfer.documentNo,
                                status: transfer.status,
                              });
                              setIsCompleteDialogOpen(true);
                            }}
                          >
                            Hoàn tất
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tạo chuyển kho mới</DialogTitle>
            <DialogDescription>
              Chuyển nguyên liệu từ kho chính (MAIN) sang kho bếp (KITCHEN).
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
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="sourceWarehouseId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Kho nguồn (MAIN)</FieldLabel>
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
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="destWarehouseId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Kho đích (KITCHEN)</FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Chọn kho bếp" />
                      </SelectTrigger>
                      <SelectContent>
                        {kitchenWarehouses.map((wh) => (
                          <SelectItem key={wh.id} value={wh.id}>
                            {wh.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                      lotNo: "",
                      expiryDate: "",
                      requestedQty: 0,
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
                  className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-end"
                >
                  <Controller
                    name={`lines.${index}.ingredientId`}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={field.name}>Nguyên liệu</FieldLabel>
                        <Select
                          name={field.name}
                          value={field.value}
                          onValueChange={field.onChange}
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
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                  <FieldLabel htmlFor={field.name}>Ghi chú (tùy chọn)</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ghi chú..."
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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

      {/* Complete Dialog */}
      <Dialog open={isCompleteDialogOpen} onOpenChange={setIsCompleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hoàn tất chuyển kho</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn hoàn tất chuyển kho "{selectedTransfer?.documentNo}"?
              Hành động này sẽ trừ kho tại MAIN và cộng kho tại KITCHEN.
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
            <Button type="button" onClick={handleComplete}>
              Xác nhận hoàn tất
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}