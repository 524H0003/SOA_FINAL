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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import {
  PERMISSIONS,
  type StockTransferRecord,
  type WarehouseStockItem,
} from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";
import { InventoryWarehouseStatusCards } from "./InventoryWarehouseStatusCards";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";

/** Warehouse type schema. */
const warehouseSchema = z.object({
  name: z.string().min(1, "Tên kho là bắt buộc"),
  warehouseType: z.enum(["MAIN", "ZONE"] as const, {
    message: "Loại kho là bắt buộc",
  }),
  parentWarehouseId: z.string().nullable().optional(),
  isDefault: z.boolean(),
  storageType: z.string(),
  location: z.string().nullable().optional(),
});

type WarehouseFormValues = z.infer<typeof warehouseSchema>;

type WarehouseWithId = WarehouseFormValues & { id: string };

/** Warehouse management section. */
export function InventoryWarehouseSection({
  warehouses,
  warehouseStocks = [],
  stockTransfers = [],
  branchId,
  currentUser,
  onRefresh,
}: {
  readonly warehouses: readonly {
    readonly id: string;
    readonly name: string;
    readonly warehouseType: "MAIN" | "ZONE";
    readonly parentWarehouseId: string | null;
    readonly isDefault: boolean;
    readonly storageType: string;
    readonly location?: string | null;
    readonly isActive?: boolean;
  }[];
  readonly warehouseStocks?: readonly WarehouseStockItem[];
  readonly stockTransfers?: readonly StockTransferRecord[];
  readonly branchId: string;
  readonly currentUser: { readonly bitmask: number } | null;
  readonly onRefresh: () => void;
}): React.JSX.Element {
  const hasInventoryMan = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] =
    useState<WarehouseWithId | null>(null);

  const defaultWarehouseType: "MAIN" | "ZONE" = "MAIN";
  const form = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      name: "",
      warehouseType: defaultWarehouseType,
      parentWarehouseId: null,
      isDefault: false,
      storageType: "Kho tổng",
      location: null,
    },
  });

  const mainWarehouses = warehouses.filter((w) => w.warehouseType === "MAIN");
  const zoneWarehouses = warehouses.filter((w) => w.warehouseType === "ZONE");

  const onSubmit = async (data: WarehouseFormValues) => {
    if (!hasInventoryMan) {
      toast.error("Bạn không có quyền quản lý kho");
      return;
    }

    // Validate: Only one MAIN warehouse
    if (data.warehouseType === "MAIN" && mainWarehouses.length > 0) {
      toast.error("Chỉ được tạo một kho chính (MAIN)");
      return;
    }

    // Validate: ZONE must have parent MAIN
    if (data.warehouseType === "ZONE" && !data.parentWarehouseId) {
      toast.error("Kho khu vực (ZONE) phải có kho chính (MAIN) làm cha");
      return;
    }

    const res = await restaurantService.addWarehouse(
      branchId,
      data.name,
      data.warehouseType,
      data.parentWarehouseId,
      data.isDefault,
    );

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    toast.success(res.message);
    setIsCreateDialogOpen(false);
    form.reset();
    onRefresh();
  };

  const handleDelete = async () => {
    if (!selectedWarehouse || !hasInventoryMan) {
      return;
    }

    // Prevent deleting MAIN warehouse
    if (selectedWarehouse.warehouseType === "MAIN") {
      toast.error("Không thể xóa kho chính (MAIN)");
      setIsDeleteDialogOpen(false);
      return;
    }

    // Prevent deleting if it has children
    const hasChildren = zoneWarehouses.some(
      (w) => w.parentWarehouseId === selectedWarehouse.id,
    );
    if (hasChildren) {
      toast.error("Không thể xóa kho đang có kho con");
      setIsDeleteDialogOpen(false);
      return;
    }

    const res = await restaurantService.deleteWarehouse(selectedWarehouse.id);
    setIsDeleteDialogOpen(false);
    setSelectedWarehouse(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Quản lý Kho</h2>
        {hasInventoryMan && (
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            + Tạo kho mới
          </Button>
        )}
      </div>

      <InventoryWarehouseStatusCards
        warehouses={warehouses}
        warehouseStocks={warehouseStocks}
        stockTransfers={stockTransfers}
      />

      {/* MAIN Warehouses */}
      <div className="space-y-3">
        <h3 className="text-muted-foreground text-lg font-semibold">
          Kho chính (MAIN)
        </h3>
        {mainWarehouses.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Chưa có kho chính nào. Hãy tạo kho chính đầu tiên.
          </p>
        ) : (
          <div className="grid gap-3">
            {mainWarehouses.map((wh) => (
              <div
                key={wh.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{wh.name}</span>
                    {wh.isDefault && <Badge variant="default">Mặc định</Badge>}
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {wh.storageType}
                    {wh.location && ` • ${wh.location}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {hasInventoryMan && wh.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      title="Kho mặc định không thể sửa"
                    >
                      Sửa
                    </Button>
                  )}
                  {hasInventoryMan && !wh.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedWarehouse(wh);
                        setIsDeleteDialogOpen(true);
                      }}
                    >
                      Xóa
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ZONE Warehouses */}
      <div className="space-y-3">
        <h3 className="text-muted-foreground text-lg font-semibold">
          Kho khu vực — Bếp / Bar (ZONE)
        </h3>
        {zoneWarehouses.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Chưa có kho khu vực (Bếp / Bar) nào.
          </p>
        ) : (
          <div className="grid gap-3">
            {zoneWarehouses.map((wh) => {
              const parent = mainWarehouses.find(
                (m) => m.id === wh.parentWarehouseId,
              );
              return (
                <div
                  key={wh.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">{wh.name}</span>
                      <Badge variant="outline">ZONE</Badge>
                    </div>
                    <p className="text-muted-foreground truncate text-sm">
                      Cha: {parent?.name ?? "Không xác định"} • {wh.storageType}
                      {wh.location && ` • ${wh.location}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {hasInventoryMan && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedWarehouse(wh);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tạo kho mới</DialogTitle>
            <DialogDescription>
              Tạo kho chính (MAIN) hoặc kho khu vực — Bếp / Bar (ZONE).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Tên kho</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ví dụ: Kho chính, Kho Bếp, Kho Bar"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="warehouseType"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Loại kho</FieldLabel>
                  <Select
                    name={field.name}
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val);
                      if (
                        val === "ZONE" &&
                        mainWarehouses[0] &&
                        !form.getValues("parentWarehouseId")
                      ) {
                        form.setValue(
                          "parentWarehouseId",
                          mainWarehouses[0].id,
                        );
                      }
                    }}
                  >
                    <SelectTrigger
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Chọn loại kho" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MAIN">Kho chính (MAIN)</SelectItem>
                      <SelectItem value="ZONE">
                        Kho khu vực — Bếp / Bar (ZONE)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            {form.watch("warehouseType") === "ZONE" && (
              <Controller
                name="parentWarehouseId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Kho cha (MAIN)</FieldLabel>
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
            )}
            <Controller
              name="storageType"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Loại lưu trữ</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ví dụ: Kho lạnh, Kho khô"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="location"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Vị trí (tùy chọn)
                  </FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ví dụ: Tầng 1, Phòng A"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(e.target.value)}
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
              <Button type="submit">Tạo kho</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa kho</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa kho "{selectedWarehouse?.name}"?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete}>
              Xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
