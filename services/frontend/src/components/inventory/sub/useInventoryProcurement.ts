import { type Dispatch, type SetStateAction } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import {
  getTodayYmd,
  type PoDraftLine,
} from "@/src/components/inventory/inventoryHelpers";
import {
  type CreatePurchaseOrderLineInput,
  restaurantService,
} from "@/src/services/MockRestaurantService";
import {
  type Ingredient,
  type PurchaseOrder,
  type RestaurantState,
  type Warehouse,
} from "@/src/types/restaurant";

/** Parameters required by useInventoryProcurement. */
export interface InventoryProcurementParams {
  /** Current restaurant state. */
  readonly state: RestaurantState;
  /** Reloads the shared restaurant state. */
  readonly refreshState: () => void;
  /** Changes the active inventory tab. */
  readonly setActiveTab: Dispatch<SetStateAction<string>>;
  /** Warehouses belonging to the active branch. */
  readonly branchWarehouses: readonly Warehouse[];
  /** Ingredients available in the active branch. */
  readonly branchIngredients: readonly Ingredient[];
  /** Clears a field error from the given error map. */
  readonly clearFieldError: (
    setter: Dispatch<SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Name of the ingredient being created. */
  readonly newIngName: string;
  /** Updates the new ingredient name. */
  readonly setNewIngName: Dispatch<SetStateAction<string>>;
  /** Category for the ingredient being created. */
  readonly newIngCategory: string;
  /** Updates the new ingredient category. */
  readonly setNewIngCategory: Dispatch<SetStateAction<string>>;
  /** Stock unit for the new ingredient. */
  readonly newIngUnit: string;
  /** Updates the new ingredient unit. */
  readonly setNewIngUnit: Dispatch<SetStateAction<string>>;
  /** Shelf life in hours for the new ingredient. */
  readonly newIngShelfLifeHours: string;
  /** Updates the new ingredient shelf life. */
  readonly setNewIngShelfLifeHours: Dispatch<SetStateAction<string>>;
  /** Initial quantity for the new ingredient. */
  readonly newIngQty: string;
  /** Updates the new ingredient quantity. */
  readonly setNewIngQty: Dispatch<SetStateAction<string>>;
  /** Minimum stock level for the new ingredient. */
  readonly newIngMin: string;
  /** Updates the new ingredient minimum stock. */
  readonly setNewIngMin: Dispatch<SetStateAction<string>>;
  /** Primary expiry setting for the new ingredient. */
  readonly newIngPrimaryExpiry: string;
  /** Updates the new ingredient primary expiry. */
  readonly setNewIngPrimaryExpiry: Dispatch<SetStateAction<string>>;
  /** Updates ingredient form validation errors. */
  readonly setIngErrors: Dispatch<SetStateAction<Map<string, string>>>;
  /** Changes the ingredient modal visibility. */
  readonly setIngModalOpen: Dispatch<SetStateAction<boolean>>;
  /** Name of the supplier being created. */
  readonly supName: string;
  /** Updates the supplier name. */
  readonly setSupName: Dispatch<SetStateAction<string>>;
  /** Phone number of the supplier. */
  readonly supPhone: string;
  /** Updates the supplier phone number. */
  readonly setSupPhone: Dispatch<SetStateAction<string>>;
  /** Category for the supplier being created. */
  readonly supCategory: string;
  /** Updates the supplier category. */
  readonly setSupCategory: Dispatch<SetStateAction<string>>;
  /** Contract details for the supplier. */
  readonly supContract: string;
  /** Updates the supplier contract. */
  readonly setSupContract: Dispatch<SetStateAction<string>>;
  /** Updates supplier form validation errors. */
  readonly setSupErrors: Dispatch<SetStateAction<Map<string, string>>>;
  /** Changes the supplier modal visibility. */
  readonly setSupModalOpen: Dispatch<SetStateAction<boolean>>;
  /** Supplier selected for the purchase order. */
  readonly poSupplierId: string;
  /** Updates the purchase-order supplier. */
  readonly setPoSupplierId: Dispatch<SetStateAction<string>>;
  /** Order date for the purchase order. */
  readonly poOrderDate: string;
  /** Updates the purchase-order date. */
  readonly setPoOrderDate: Dispatch<SetStateAction<string>>;
  /** Expected delivery date for the purchase order. */
  readonly poExpectedDate: string;
  /** Updates the purchase-order expected date. */
  readonly setPoExpectedDate: Dispatch<SetStateAction<string>>;
  /** Note attached to the purchase order. */
  readonly poNote: string;
  /** Updates the purchase-order note. */
  readonly setPoNote: Dispatch<SetStateAction<string>>;
  /** Draft lines for the purchase order. */
  readonly poDraftLines: readonly PoDraftLine[];
  /** Updates the purchase-order draft lines. */
  readonly setPoDraftLines: Dispatch<SetStateAction<readonly PoDraftLine[]>>;
  /** Updates purchase-order validation errors. */
  readonly setPoErrors: Dispatch<SetStateAction<Map<string, string>>>;
  /** Changes the purchase-order modal visibility. */
  readonly setPoModalOpen: Dispatch<SetStateAction<boolean>>;
  /** Purchase order selected for receipt. */
  readonly receivePoTarget: PurchaseOrder | null;
  /** Changes the purchase order being received. */
  readonly setReceivePoTarget: Dispatch<SetStateAction<PurchaseOrder | null>>;
  /** Received quantity inputs keyed by purchase-order line. */
  readonly receiptInputs: Map<string, string>;
  /** Updates received item quantity inputs. */
  readonly setReceiptInputs: Dispatch<SetStateAction<Map<string, string>>>;
  /** Expiry inputs keyed by received purchase-order line. */
  readonly receiptExpiries: Map<string, string>;
  /** Updates received item expiry inputs. */
  readonly setReceiptExpiries: Dispatch<SetStateAction<Map<string, string>>>;
}

/** Procurement, ingredient creation, supplier, and PO lifecycle handlers. */
export function useInventoryProcurement(params: InventoryProcurementParams) {
  const {
    state,
    refreshState,
    setActiveTab,
    branchWarehouses,
    branchIngredients,
    clearFieldError,
    newIngName,
    setNewIngName,
    newIngCategory,
    setNewIngCategory,
    newIngUnit,
    setNewIngUnit,
    newIngShelfLifeHours,
    setNewIngShelfLifeHours,
    newIngQty,
    setNewIngQty,
    newIngMin,
    setNewIngMin,
    newIngPrimaryExpiry,
    setNewIngPrimaryExpiry,
    setIngErrors,
    setIngModalOpen,
    supName,
    setSupName,
    supPhone,
    setSupPhone,
    supCategory,
    setSupCategory,
    supContract,
    setSupContract,
    setSupErrors,
    setSupModalOpen,
    poSupplierId,
    setPoSupplierId,
    poOrderDate,
    setPoOrderDate,
    poExpectedDate,
    setPoExpectedDate,
    poNote,
    setPoNote,
    poDraftLines,
    setPoDraftLines,
    setPoErrors,
    setPoModalOpen,
    receivePoTarget,
    setReceivePoTarget,
    receiptInputs,
    setReceiptInputs,
    receiptExpiries,
    setReceiptExpiries,
  } = params;
  /** Opens the create-ingredient modal with cleared fields. */
  function openCreateIngredientModal(): void {
    setNewIngName("");
    setNewIngCategory("");
    setNewIngUnit("");
    setNewIngShelfLifeHours("");
    setNewIngQty("");
    setNewIngMin("");
    setNewIngPrimaryExpiry("");
    setIngErrors(new Map<string, string>());
    setIngModalOpen(true);
  }

  /** Validates and creates a new ingredient inside active branch warehouse. */
  function handleCreateIngredient(): void {
    const resolvedWh = branchWarehouses[0]?.id ?? "";
    const qtyNum = Number(newIngQty);
    const minNum = Number(newIngMin);
    const shelfLifeNum = Number(newIngShelfLifeHours);
    const todayYmd = getTodayYmd();
    const nextErrors = new Map<string, string>();

    if (newIngName.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên nguyên liệu.");
    }
    if (newIngCategory.trim().length === 0) {
      nextErrors.set("category", "Vui lòng chọn nhóm nguyên liệu.");
    }
    if (!resolvedWh) {
      nextErrors.set("name", "Chi nhánh hiện tại chưa có kho lưu trữ.");
    }
    if (newIngUnit.trim().length === 0) {
      nextErrors.set("unit", "Vui lòng chọn đơn vị tính chuẩn.");
    }
    if (
      newIngShelfLifeHours.trim().length === 0 ||
      Number.isNaN(shelfLifeNum) ||
      shelfLifeNum <= 0
    ) {
      nextErrors.set("shelfLife", "Vui lòng nhập số giờ hợp lệ (> 0).");
    }
    if (newIngQty.trim().length === 0 || Number.isNaN(qtyNum) || qtyNum < 0) {
      nextErrors.set("qty", "Vui lòng nhập tồn đầu hợp lệ (>= 0).");
    }
    if (newIngMin.trim().length === 0 || Number.isNaN(minNum) || minNum < 0) {
      nextErrors.set("min", "Vui lòng nhập ngưỡng cảnh báo (>= 0).");
    }
    if (
      !Number.isNaN(qtyNum) &&
      qtyNum > 0 &&
      newIngPrimaryExpiry.trim().length === 0
    ) {
      nextErrors.set("expiry", "Vui lòng chọn HSD gốc khi có tồn đầu.");
    } else if (
      newIngPrimaryExpiry.trim().length > 0 &&
      newIngPrimaryExpiry < todayYmd
    ) {
      nextErrors.set("expiry", "HSD gốc không được nhỏ hơn ngày hôm nay.");
    }
    if (nextErrors.size > 0) {
      setIngErrors(nextErrors);
      return;
    }

    const res = restaurantService.addIngredient({
      name: newIngName,
      category: newIngCategory,
      warehouseId: resolvedWh,
      unit: newIngUnit,
      physical: qtyNum,
      minThreshold: minNum,
      primaryExpiryDate: newIngPrimaryExpiry || undefined,
      openedShelfLifeHours: shelfLifeNum,
    });
    if (!res.ok) {
      setIngErrors(new Map([["name", res.message]]));
      return;
    }
    setIngErrors(new Map<string, string>());
    setIngModalOpen(false);
    toast.success(res.message);
    refreshState();
  }

  /** Opens Add Supplier modal with blank inputs. */
  function openCreateSupplierModal(): void {
    setSupName("");
    setSupPhone("");
    setSupCategory("");
    setSupContract("");
    setSupErrors(new Map<string, string>());
    setSupModalOpen(true);
  }

  /** Validates and saves a new signed supplier into DB. */
  function handleCreateSupplier(): void {
    const nextErrors = new Map<string, string>();
    if (supName.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên nhà cung cấp.");
    }
    if (supContract.trim().length === 0) {
      nextErrors.set("contract", "Vui lòng nhập mã hợp đồng ký kết.");
    }
    if (supPhone.trim().length === 0) {
      nextErrors.set("phone", "Vui lòng nhập số điện thoại liên hệ.");
    }
    if (supCategory.trim().length === 0) {
      nextErrors.set("category", "Vui lòng nhập nhóm hàng cung ứng.");
    }
    if (nextErrors.size > 0) {
      setSupErrors(nextErrors);
      return;
    }

    const res = restaurantService.addSupplier({
      name: supName,
      phone: supPhone,
      category: supCategory,
      contractCode: supContract,
    });
    if (!res.ok) {
      setSupErrors(new Map([["contract", res.message]]));
      return;
    }
    setSupErrors(new Map<string, string>());
    setSupModalOpen(false);
    refreshState();
  }

  /**
   * Opens Purchase Order modal pre-selecting either one or multiple
   * ingredients.
   */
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
    if (preselectedIds.length > 0) {
      setPoDraftLines(
        preselectedIds.map((id, idx) => ({
          rowKey: `row-${Date.now()}-${idx}`,
          ingredientId: id,
          orderedQty: "",
          unitCost: "",
        })),
      );
    } else {
      setPoDraftLines([
        {
          rowKey: `row-${Date.now()}-0`,
          ingredientId: "",
          orderedQty: "",
          unitCost: "",
        },
      ]);
    }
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

  /** Updates field on a specific PO draft line cleanly without object mutation. */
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
      clearFieldError(setPoErrors, `${rowKey}:ingredientId`);
    }
    if (patch.orderedQty !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:orderedQty`);
    }
    if (patch.unitCost !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:unitCost`);
    }
  }

  /** Submits a new PENDING purchase order without touching physical stock yet. */
  function handleSubmitPurchaseOrder(): void {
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

    const res = restaurantService.createPurchaseOrder({
      branchId: state.activeBranchId,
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
    setActiveTab("procurement");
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

  /** Posts actual hand-counted goods receipt and adds stock into DB. */
  function handleConfirmReceivePo(): void {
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

    const res = restaurantService.receivePurchaseOrder(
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
  function handleCancelPo(poId: string): void {
    const res = restaurantService.cancelPurchaseOrder(poId);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    refreshState();
    toast.info(res.message);
  }

  /** Adds or updates an ingredient entry inside dish BOM recipe. */
  return {
    openCreateIngredientModal,
    handleCreateIngredient,
    openCreateSupplierModal,
    handleCreateSupplier,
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
