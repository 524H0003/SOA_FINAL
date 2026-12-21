import { type Dispatch, type SetStateAction } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import {
  findSavedSupplierSku,
  getTodayYmd,
  type PoDraftLine,
  validateAndBuildPoDraft,
} from "@/src/components/inventory/inventoryHelpers";
import { restaurantService } from "@/src/services/restaurantService";
import {
  type Ingredient,
  type PurchaseOrder,
  type RestaurantState,
  type Warehouse,
} from "@/src/types/restaurant";

/** Parameters required by useInventoryProcurement. */
export interface InventoryProcurementParams {
  readonly state: RestaurantState;
  readonly refreshState: () => void;
  readonly setActiveTab: Dispatch<SetStateAction<string>>;
  readonly branchWarehouses: readonly Warehouse[];
  readonly branchIngredients: readonly Ingredient[];
  readonly clearFieldError: (
    setter: Dispatch<SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  readonly newIngSku: string;
  readonly setNewIngSku: Dispatch<SetStateAction<string>>;
  readonly newIngName: string;
  readonly setNewIngName: Dispatch<SetStateAction<string>>;
  readonly newIngCategory: string;
  readonly setNewIngCategory: Dispatch<SetStateAction<string>>;
  readonly newIngUnit: string;
  readonly setNewIngUnit: Dispatch<SetStateAction<string>>;
  readonly newIngShelfLifeHours: string;
  readonly setNewIngShelfLifeHours: Dispatch<SetStateAction<string>>;
  readonly newIngQty: string;
  readonly setNewIngQty: Dispatch<SetStateAction<string>>;
  readonly newIngMin: string;
  readonly setNewIngMin: Dispatch<SetStateAction<string>>;
  readonly newIngPrimaryExpiry: string;
  readonly setNewIngPrimaryExpiry: Dispatch<SetStateAction<string>>;
  readonly setIngErrors: Dispatch<SetStateAction<Map<string, string>>>;
  readonly setIngModalOpen: Dispatch<SetStateAction<boolean>>;
  readonly supName: string;
  readonly setSupName: Dispatch<SetStateAction<string>>;
  readonly supPhone: string;
  readonly setSupPhone: Dispatch<SetStateAction<string>>;
  readonly supCategory: string;
  readonly setSupCategory: Dispatch<SetStateAction<string>>;
  readonly supContract: string;
  readonly setSupContract: Dispatch<SetStateAction<string>>;
  readonly setSupErrors: Dispatch<SetStateAction<Map<string, string>>>;
  readonly setSupModalOpen: Dispatch<SetStateAction<boolean>>;
  readonly poSupplierId: string;
  readonly setPoSupplierId: Dispatch<SetStateAction<string>>;
  readonly poOrderDate: string;
  readonly setPoOrderDate: Dispatch<SetStateAction<string>>;
  readonly poExpectedDate: string;
  readonly setPoExpectedDate: Dispatch<SetStateAction<string>>;
  readonly poNote: string;
  readonly setPoNote: Dispatch<SetStateAction<string>>;
  readonly poDraftLines: readonly PoDraftLine[];
  readonly setPoDraftLines: Dispatch<SetStateAction<readonly PoDraftLine[]>>;
  readonly setPoErrors: Dispatch<SetStateAction<Map<string, string>>>;
  readonly setPoModalOpen: Dispatch<SetStateAction<boolean>>;
  readonly receivePoTarget: PurchaseOrder | null;
  readonly setReceivePoTarget: Dispatch<SetStateAction<PurchaseOrder | null>>;
  readonly receiptInputs: Map<string, string>;
  readonly setReceiptInputs: Dispatch<SetStateAction<Map<string, string>>>;
  readonly receiptExpiries: Map<string, string>;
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
    newIngSku,
    setNewIngSku,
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
  function openCreateIngredientModal(): void {
    setNewIngSku("");
    setNewIngName("");
    setNewIngCategory("");
    setNewIngUnit("");
    setNewIngShelfLifeHours("");
    setNewIngQty("0");
    setNewIngMin("0");
    setNewIngPrimaryExpiry("");
    setIngErrors(new Map<string, string>());
    setIngModalOpen(true);
  }

  /** Validates and creates a new ingredient inside active branch warehouse. */
  async function handleCreateIngredient(): Promise<void> {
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

    const res = await restaurantService.addIngredient({
      sku: newIngSku.trim() || undefined,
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
  async function handleCreateSupplier(): Promise<void> {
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

    const res = await restaurantService.addSupplier({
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
    const activeSuppliers = state.suppliers.filter((s) => s.isActive);
    const defaultSup =
      activeSuppliers.find((s) => s.isPrimary) ?? activeSuppliers[0];
    const defaultSupId = defaultSup?.id ?? "";
    const skuList = state.supplierSkus ?? [];
    setPoSupplierId(defaultSupId);
    setPoOrderDate(today);
    setPoExpectedDate(today);
    setPoNote("");
    setPoErrors(new Map<string, string>());
    if (preselectedIds.length > 0) {
      setPoDraftLines(
        preselectedIds.map((id, idx) => ({
          rowKey: `row-${Date.now()}-${idx}`,
          ingredientId: id,
          supplierSku: findSavedSupplierSku(skuList, defaultSupId, id),
          orderedQty: "",
          unitCost: "",
        })),
      );
    } else {
      setPoDraftLines([
        {
          rowKey: `row-${Date.now()}-0`,
          ingredientId: "",
          supplierSku: "",
          orderedQty: "",
          unitCost: "",
        },
      ]);
    }
    setPoModalOpen(true);
  }

  /** Switches selected PO supplier and auto-fills pre-saved supplier SKUs. */
  function handleChangePoSupplier(nextSupplierId: string): void {
    setPoSupplierId(nextSupplierId);
    clearFieldError(setPoErrors, "supplierId");
    const skuList = state.supplierSkus ?? [];
    setPoDraftLines((prev) =>
      prev.map((row) => {
        const saved = findSavedSupplierSku(
          skuList,
          nextSupplierId,
          row.ingredientId,
        );
        if (saved) {
          clearFieldError(setPoErrors, `${row.rowKey}:supplierSku`);
        }
        return { ...row, supplierSku: saved };
      }),
    );
  }

  /** Appends an empty ingredient row to PO draft modal. */
  function handleAddPoDraftRow(): void {
    setPoDraftLines((prev) => [
      ...prev,
      {
        rowKey: `row-${Date.now()}-${prev.length}`,
        ingredientId: "",
        supplierSku: "",
        orderedQty: "",
        unitCost: "",
      },
    ]);
  }

  /** Removes a row from PO draft modal. */
  function handleRemovePoDraftRow(rowKey: string): void {
    setPoDraftLines((prev) => prev.filter((r) => r.rowKey !== rowKey));
  }

  /** Updates field on a specific PO draft line cleanly without mutation. */
  function updatePoDraftLine(
    rowKey: string,
    patch: Partial<
      Pick<
        PoDraftLine,
        "ingredientId" | "supplierSku" | "orderedQty" | "unitCost"
      >
    >,
  ): void {
    const skuList = state.supplierSkus ?? [];
    setPoDraftLines((prev) =>
      prev.map((row) => {
        if (row.rowKey !== rowKey) {
          return row;
        }
        if (patch.ingredientId !== undefined) {
          const saved = findSavedSupplierSku(
            skuList,
            poSupplierId,
            patch.ingredientId,
          );
          return { ...row, ...patch, supplierSku: saved };
        }
        return { ...row, ...patch };
      }),
    );
    if (patch.ingredientId !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:ingredientId`);
      clearFieldError(setPoErrors, `${rowKey}:supplierSku`);
    }
    if (patch.supplierSku !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:supplierSku`);
    }
    if (patch.orderedQty !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:orderedQty`);
    }
    if (patch.unitCost !== undefined) {
      clearFieldError(setPoErrors, `${rowKey}:unitCost`);
    }
  }

  /** Submits a new PENDING purchase order without touching physical stock yet. */
  async function handleSubmitPurchaseOrder(): Promise<void> {
    const skuList = state.supplierSkus ?? [];
    const normalizedDrafts = poDraftLines.map((row) => ({
      ...row,
      supplierSku: findSavedSupplierSku(
        skuList,
        poSupplierId,
        row.ingredientId,
      ),
    }));
    const { errors, parsedLines } = validateAndBuildPoDraft(
      poSupplierId,
      poOrderDate,
      poExpectedDate,
      normalizedDrafts,
    );
    if (errors.size > 0) {
      setPoErrors(errors);
      return;
    }

    const res = await restaurantService.createPurchaseOrder({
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
    const verified = await restaurantService.verifyCurrentSession();
    if (verified) {
      await restaurantService.syncState(
        state.activeBranchId,
        verified.bitmask,
      );
    }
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

  /** Adds or updates an ingredient entry inside dish BOM recipe. */
  return {
    openCreateIngredientModal,
    handleCreateIngredient,
    openCreateSupplierModal,
    handleCreateSupplier,
    openCreatePoModal,
    handleChangePoSupplier,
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
