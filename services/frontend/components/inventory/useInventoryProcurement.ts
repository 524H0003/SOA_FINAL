import { useState } from "react";

import { toast } from "@/components/layout/PillToaster";
import {
  type CreatePurchaseOrderLineInput,
  restaurantService,
} from "@/src/services/RealRestaurantService";
import type { Ingredient, PurchaseOrder } from "@/src/types/restaurant";
import { getTodayYmd, type PoDraftLine } from "./inventoryHelpers";

/** Clears a single inline validation message from a field error Map. */
function deleteFieldError(
  setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
  key: string,
): void {
  setter((prev) => {
    if (!prev.has(key)) {
      return prev;
    }
    const next = new Map(prev);
    next.delete(key);
    return next;
  });
}

/** Custom hook encapsulating Purchase Order creation and goods receipt flows. */
export function useInventoryProcurement({
  activeBranchId,
  branchIngredients,
  refreshState,
  onPoCreated,
}: {
  /** Active branch UUID. */
  readonly activeBranchId: string;
  /** Ingredients belonging to active branch warehouses. */
  readonly branchIngredients: readonly Ingredient[];
  /** Triggers state sync after mutation. */
  readonly refreshState: () => void;
  /** Switches active inventory tab after PO creation. */
  readonly onPoCreated: () => void;
}) {
  const [poModalOpen, setPoModalOpen] = useState<boolean>(false);
  const [poSupplierId, setPoSupplierId] = useState<string>("");
  const [poOrderDate, setPoOrderDate] = useState<string>(() => getTodayYmd());
  const [poExpectedDate, setPoExpectedDate] = useState<string>(() =>
    getTodayYmd(),
  );
  const [poNote, setPoNote] = useState<string>("");
  const [poDraftLines, setPoDraftLines] = useState<readonly PoDraftLine[]>([]);
  const [poErrors, setPoErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );
  const [receivePoTarget, setReceivePoTarget] = useState<PurchaseOrder | null>(
    null,
  );
  const [receiptInputs, setReceiptInputs] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );
  const [receiptExpiries, setReceiptExpiries] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens PO modal pre-selecting zero, one, or multiple ingredient ids. */
  function openCreatePoModal(preselectedIds: readonly string[] = []): void {
    if (branchIngredients.length === 0) {
      toast.error("Chi nhánh chưa có nguyên liệu để lập đơn đặt hàng.");
      return;
    }
    const today = getTodayYmd();
    setPoSupplierId("");
    setPoOrderDate(today);
    setPoExpectedDate(today);
    setPoNote("");
    setPoErrors(new Map<string, string>());
    setPoDraftLines(
      preselectedIds.length > 0
        ? preselectedIds.map((id, idx) => ({
            rowKey: `row-${Date.now()}-${idx}`,
            ingredientId: id,
            orderedQty: "",
            unitCost: "",
          }))
        : [
            {
              rowKey: `row-${Date.now()}-0`,
              ingredientId: "",
              orderedQty: "",
              unitCost: "",
            },
          ],
    );
    setPoModalOpen(true);
  }

  /** Appends an empty ingredient row to PO draft modal. */
  function handleAddPoDraftRow(): void {
    setPoDraftLines((prev) => [
      ...prev,
      {
        rowKey: `row-${Date.now()}-${prev.length}`,
        ingredientId: "",
        orderedQty: "",
        unitCost: "",
      },
    ]);
  }

  /** Removes a row from PO draft modal. */
  function handleRemovePoDraftRow(rowKey: string): void {
    setPoDraftLines((prev) => prev.filter((r) => r.rowKey !== rowKey));
  }

  /** Updates a field on a specific PO draft line cleanly. */
  function updatePoDraftLine(
    rowKey: string,
    patch: Partial<
      Pick<PoDraftLine, "ingredientId" | "orderedQty" | "unitCost">
    >,
  ): void {
    setPoDraftLines((prev) =>
      prev.map((row) => (row.rowKey === rowKey ? { ...row, ...patch } : row)),
    );
    if (patch.ingredientId !== undefined) {
      deleteFieldError(setPoErrors, `${rowKey}:ingredientId`);
    }
    if (patch.orderedQty !== undefined) {
      deleteFieldError(setPoErrors, `${rowKey}:orderedQty`);
    }
    if (patch.unitCost !== undefined) {
      deleteFieldError(setPoErrors, `${rowKey}:unitCost`);
    }
  }

  /** Submits a new PENDING purchase order without touching physical stock yet. */
  async function handleSubmitPurchaseOrder(): Promise<void> {
    const nextErrors = new Map<string, string>();
    if (!poSupplierId) {
      nextErrors.set("supplierId", "Vui lòng chọn nhà cung cấp đã ký kết.");
    }
    if (!poOrderDate) {
      nextErrors.set("orderDate", "Vui lòng chọn ngày đặt hàng.");
    }
    if (!poExpectedDate) {
      nextErrors.set("expectedDate", "Vui lòng chọn ngày giao dự kiến.");
    } else if (poOrderDate && poExpectedDate < poOrderDate) {
      nextErrors.set(
        "expectedDate",
        "Ngày giao dự kiến phải từ ngày đặt hàng trở đi.",
      );
    }

    const parsedLines: CreatePurchaseOrderLineInput[] = [];
    for (const row of poDraftLines) {
      if (!row.ingredientId) {
        nextErrors.set(`${row.rowKey}:ingredientId`, "Chọn nguyên liệu.");
      }
      const qtyNum = Number(row.orderedQty);
      const costNum = Number(row.unitCost);
      if (
        row.orderedQty.trim().length === 0 ||
        Number.isNaN(qtyNum) ||
        qtyNum <= 0
      ) {
        nextErrors.set(`${row.rowKey}:orderedQty`, "Nhập SL > 0.");
      }
      if (
        row.unitCost.trim().length === 0 ||
        Number.isNaN(costNum) ||
        costNum < 0
      ) {
        nextErrors.set(`${row.rowKey}:unitCost`, "Nhập đơn giá >= 0.");
      }
      if (
        row.ingredientId &&
        !Number.isNaN(qtyNum) &&
        qtyNum > 0 &&
        !Number.isNaN(costNum) &&
        costNum >= 0
      ) {
        parsedLines.push({
          ingredientId: row.ingredientId,
          orderedQty: qtyNum,
          unitCost: costNum,
        });
      }
    }

    if (nextErrors.size > 0) {
      setPoErrors(nextErrors);
      return;
    }

    const res = await restaurantService.createPurchaseOrder({
      branchId: activeBranchId,
      supplierId: poSupplierId,
      orderDate: poOrderDate,
      expectedDate: poExpectedDate,
      note: poNote,
      lines: parsedLines,
    });
    if (!res.ok) {
      setPoErrors(new Map([["supplierId", res.message]]));
      return;
    }
    setPoErrors(new Map<string, string>());
    setPoModalOpen(false);
    onPoCreated();
    refreshState();
  }

  /** Opens Goods Receipt hand-counting modal with empty count inputs. */
  function openReceivePoModal(po: PurchaseOrder): void {
    setReceiptInputs(new Map<string, string>());
    setReceiptExpiries(new Map<string, string>());
    setReceivePoTarget(po);
  }

  /** Updates hand-counted quantity string for one PO receipt line. */
  function updateReceiptInput(ingredientId: string, val: string): void {
    setReceiptInputs((prev) => {
      const next = new Map(prev);
      next.set(ingredientId, val);
      return next;
    });
  }

  /** Updates supplier primary expiry date for one PO receipt line. */
  function updateReceiptExpiry(ingredientId: string, val: string): void {
    setReceiptExpiries((prev) => {
      const next = new Map(prev);
      next.set(ingredientId, val);
      return next;
    });
  }

  /** Posts actual hand-counted goods receipt into warehouse stock. */
  async function handleConfirmReceivePo(): Promise<void> {
    if (!receivePoTarget) {
      return;
    }
    const parsedMap = new Map<string, number>();
    for (const line of receivePoTarget.lines) {
      const rawVal = (receiptInputs.get(line.ingredientId) ?? "").trim();
      const num = Number(rawVal);
      if (rawVal.length === 0 || Number.isNaN(num) || num < 0) {
        toast.error(
          `Vui lòng tự nhập số đếm thực nhận cho "${line.ingredientName}".`,
        );
        return;
      }
      parsedMap.set(line.ingredientId, num);
    }

    const res = await restaurantService.receivePurchaseOrder(
      receivePoTarget.id,
      parsedMap,
      receiptExpiries,
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setReceivePoTarget(null);
    refreshState();
    toast.success(res.message);
  }

  /** Cancels a PENDING purchase order. */
  async function handleCancelPo(poId: string): Promise<void> {
    const res = await restaurantService.cancelPurchaseOrder(poId);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    refreshState();
    toast.info(res.message);
  }

  return {
    poModalOpen,
    setPoModalOpen,
    poSupplierId,
    setPoSupplierId,
    poOrderDate,
    setPoOrderDate,
    poExpectedDate,
    setPoExpectedDate,
    poNote,
    setPoNote,
    poDraftLines,
    poErrors,
    setPoErrors,
    receivePoTarget,
    setReceivePoTarget,
    receiptInputs,
    receiptExpiries,
    openCreatePoModal,
    handleAddPoDraftRow,
    handleRemovePoDraftRow,
    updatePoDraftLine,
    handleSubmitPurchaseOrder,
    openReceivePoModal,
    updateReceiptInput,
    updateReceiptExpiry,
    handleConfirmReceivePo,
    handleCancelPo,
  };
}
