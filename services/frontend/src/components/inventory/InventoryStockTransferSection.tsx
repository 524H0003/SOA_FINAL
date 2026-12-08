import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import { PERMISSIONS, type StockTransferRecord } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";
import { useFieldArray, useForm } from "react-hook-form";
import {
  InventoryStockTransferDialogs,
  type TransferFormValues,
  transferSchema,
} from "./InventoryStockTransferDialogs";

/** Stock transfer section. */
export function InventoryStockTransferSection({
  warehouses,
  ingredients,
  stockTransfers = [],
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
  readonly ingredients: readonly {
    readonly id: string;
    readonly name: string;
    readonly unit: string;
  }[];
  readonly stockTransfers?: readonly StockTransferRecord[];
  readonly currentUser: { readonly bitmask: number } | null;
  readonly onRefresh: () => void;
}): React.JSX.Element {
  const hasInventoryMan = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<{
    id: string;
    documentNo: string;
    status: string;
  } | null>(null);

  const mainWarehouses = warehouses.filter((w) => w.warehouseType === "MAIN");
  const zoneWarehouses = warehouses.filter((w) => w.warehouseType === "ZONE");
  const draftRequests = stockTransfers.filter((t) => t.status === "DRAFT");
  const ingredientNameById = new Map(ingredients.map((i) => [i.id, i.name]));

  const renderTransferBadge = (status: string): React.JSX.Element => {
    switch (status) {
      case "DRAFT":
        return <Badge variant="secondary">Chờ lấy hàng (DRAFT)</Badge>;
      case "IN_TRANSIT":
        return <Badge variant="default">Đang chuyển xuống KDS</Badge>;
      case "RECEIVED":
        return <Badge variant="outline">KDS đã nhận</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      documentNo: "",
      sourceWarehouseId: "",
      destWarehouseId: "",
      lines: [
        {
          ingredientId: "",
          lotNo: "LOT-001",
          expiryDate: "",
          requestedQty: 1,
          unit: "",
        },
      ],
      notes: "",
    },
  });

  const {
    fields: lineFields,
    append: appendLine,
    remove: removeLine,
  } = useFieldArray({
    control: form.control,
    name: "lines",
  });

  const onSubmit = async (data: TransferFormValues) => {
    if (!hasInventoryMan) {
      toast.error("Bạn không có quyền quản lý chuyển kho");
      return;
    }

    // Validate: source must be MAIN, dest must be ZONE
    const source = mainWarehouses.find((w) => w.id === data.sourceWarehouseId);
    const dest = zoneWarehouses.find((w) => w.id === data.destWarehouseId);

    if (!source) {
      toast.error("Kho nguồn phải là kho chính (MAIN)");
      return;
    }
    if (!dest) {
      toast.error("Kho đích phải là kho khu vực Bếp / Bar (ZONE)");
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
      sourceWarehouseId: mainWarehouses[0]?.id ?? "",
      destWarehouseId: zoneWarehouses[0]?.id ?? "",
      lines: [
        {
          ingredientId: "",
          lotNo: "LOT-001",
          expiryDate: "",
          requestedQty: 1,
          unit: "",
        },
      ],
      notes: "",
    });
    onRefresh();
  };

  const handleComplete = async () => {
    if (!selectedTransfer || !hasInventoryMan) {
      return;
    }

    const res = await restaurantService.completeStockTransfer(
      selectedTransfer.id,
    );

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    toast.success(`Đã hoàn tất chuyển kho ${selectedTransfer.documentNo}`);
    setIsCompleteDialogOpen(false);
    setSelectedTransfer(null);
    onRefresh();
  };

  const handleShipTransfer = async (transfer: StockTransferRecord) => {
    if (!hasInventoryMan || busyTransferId) {
      return;
    }
    setBusyTransferId(transfer.id);
    const res = await restaurantService.shipStockTransfer(transfer.id);
    setBusyTransferId(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  };

  const handleReceiveTransfer = async (transfer: StockTransferRecord) => {
    if (!hasInventoryMan || busyTransferId) {
      return;
    }
    setBusyTransferId(transfer.id);
    const res = await restaurantService.receiveStockTransfer(transfer.id);
    setBusyTransferId(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Chuyển kho (MAIN → ZONE)</h2>
        {hasInventoryMan && (
          <Button
            onClick={() => {
              if (!form.getValues("sourceWarehouseId") && mainWarehouses[0]) {
                form.setValue("sourceWarehouseId", mainWarehouses[0].id);
              }
              if (!form.getValues("destWarehouseId") && zoneWarehouses[0]) {
                form.setValue("destWarehouseId", zoneWarehouses[0].id);
              }
              if (!form.getValues("documentNo")) {
                const datePart = new Date()
                  .toISOString()
                  .slice(2, 10)
                  .replace(/-/g, "");
                const seqPart = String(Date.now()).slice(-3);
                form.setValue("documentNo", `ST-${datePart}-${seqPart}`);
              }
              setIsCreateDialogOpen(true);
            }}
          >
            + Tạo chuyển kho mới
          </Button>
        )}
      </div>

      {/* Transfers List */}
      {draftRequests.length > 0 && (
        <div
          className={
            "rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm " +
            "text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 " +
            "dark:text-amber-200"
          }
        >
          Có <strong>{draftRequests.length}</strong> phiếu yêu cầu nguyên liệu
          (DRAFT) từ KDS đang chờ xuất kho. Sau khi vào kho lấy nguyên liệu, bấm{" "}
          <strong>Xác nhận đã lấy</strong> để chuyển xuống Bếp / Bar.
        </div>
      )}
      <div className="space-y-3">
        <h3 className="text-muted-foreground text-lg font-semibold">
          Danh sách chuyển kho
        </h3>
        {stockTransfers.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Chưa có phiếu chuyển kho nào.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số chứng từ</TableHead>
                <TableHead>Kho nguồn → Đích</TableHead>
                <TableHead>Nguyên liệu</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stockTransfers.map((transfer) => {
                const source = warehouses.find(
                  (w) => w.id === transfer.sourceWarehouseId,
                );
                const dest = warehouses.find(
                  (w) => w.id === transfer.destWarehouseId,
                );
                const linesText = transfer.lines
                  .map((l) => {
                    const name =
                      ingredientNameById.get(l.ingredientId) ?? l.ingredientId;
                    return `${name}: ${l.requestedQty} ${l.unit}`;
                  })
                  .join(", ");
                const isBusy = busyTransferId === transfer.id;
                return (
                  <TableRow key={transfer.id}>
                    <TableCell className="max-w-[150px] truncate font-mono">
                      {transfer.documentNo}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs">
                      {source?.name ?? transfer.sourceWarehouseId} →{" "}
                      {dest?.name ?? transfer.destWarehouseId}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs">
                      {linesText || "—"}
                    </TableCell>
                    <TableCell>{renderTransferBadge(transfer.status)}</TableCell>
                    <TableCell className="text-xs">
                      {transfer.requestedAt
                        ? new Date(transfer.requestedAt).toLocaleDateString(
                            "vi-VN",
                          )
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {transfer.status === "DRAFT" && hasInventoryMan && (
                          <>
                            <Button
                              variant="default"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleShipTransfer(transfer)}
                            >
                              Xác nhận đã lấy
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                setSelectedTransfer({
                                  id: transfer.id,
                                  documentNo: transfer.documentNo,
                                  status: transfer.status,
                                });
                                setIsCompleteDialogOpen(true);
                              }}
                            >
                              Hoàn tất ngay
                            </Button>
                          </>
                        )}
                        {transfer.status === "IN_TRANSIT" &&
                          hasInventoryMan && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReceiveTransfer(transfer)
                              }
                            >
                              Xác nhận hộ KDS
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

      <InventoryStockTransferDialogs
        isCreateDialogOpen={isCreateDialogOpen}
        setIsCreateDialogOpen={setIsCreateDialogOpen}
        form={form}
        onSubmit={onSubmit}
        mainWarehouses={mainWarehouses}
        zoneWarehouses={zoneWarehouses}
        lineFields={lineFields}
        appendLine={appendLine}
        removeLine={removeLine}
        ingredients={ingredients}
        isCompleteDialogOpen={isCompleteDialogOpen}
        setIsCompleteDialogOpen={setIsCompleteDialogOpen}
        selectedTransfer={selectedTransfer}
        onComplete={handleComplete}
      />
    </div>
  );
}
