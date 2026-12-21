import { useState } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import { computeAvailableStock } from "@/src/services/real-service/utils";
import {
  type BomItem,
  type Ingredient,
  PERMISSIONS,
  type PurchaseOrder,
} from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";
import {
  type PoDraftLine,
  getTodayYmd,
  groupIngredientsByCategory,
} from "@/src/components/inventory/inventoryHelpers";
import { useInventoryProcurement } from "./useInventoryProcurement";

/** Controller hook for inventory, procurement, BOM, and stocktake console. */
export function useInventoryController() {
  const { state, currentUser, refreshState } = useRestaurant();
  const hasInventoryMan = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );

  const [activeTab, setActiveTab] = useState<string>(() =>
    hasInventoryMan ? "stock" : "prices",
  );
  const [query, setQuery] = useState<string>("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("ALL");

  const [ingModalOpen, setIngModalOpen] = useState<boolean>(false);
  const [newIngSku, setNewIngSku] = useState<string>("");
  const [newIngName, setNewIngName] = useState<string>("");
  const [newIngCategory, setNewIngCategory] = useState<string>("");
  const [newIngUnit, setNewIngUnit] = useState<string>("");
  const [newIngShelfLifeHours, setNewIngShelfLifeHours] = useState<string>("");
  const [newIngQty, setNewIngQty] = useState<string>("0");
  const [newIngMin, setNewIngMin] = useState<string>("0");
  const [newIngPrimaryExpiry, setNewIngPrimaryExpiry] = useState<string>("");
  const [ingErrors, setIngErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [collapsedStockGroups, setCollapsedStockGroups] = useState<Set<string>>(
    () => new Set<string>(),
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set<string>(),
  );

  const [supModalOpen, setSupModalOpen] = useState<boolean>(false);
  const [supName, setSupName] = useState<string>("");
  const [supPhone, setSupPhone] = useState<string>("");
  const [supCategory, setSupCategory] = useState<string>("");
  const [supContract, setSupContract] = useState<string>("");
  const [supErrors, setSupErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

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

  const selectedBomMenuId = state.menuItems[0]?.id ?? "";
  const [bomModalOpen, setBomModalOpen] = useState<boolean>(false);
  const [bomIngId, setBomIngId] = useState<string>("");
  const [bomQty, setBomQty] = useState<string>("");
  const bomEditingExisting = false;
  const [bomErrors, setBomErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const [countedInputs, setCountedInputs] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const activeBranch = state.branches.find(
    (b) => b.id === state.activeBranchId,
  );
  const branchWarehouses = state.warehouses.filter(
    (w) => w.branchId === state.activeBranchId,
  );
  const branchWarehouseIds = new Set(branchWarehouses.map((w) => w.id));
  const branchIngredients = state.ingredients.filter((i) =>
    branchWarehouseIds.has(i.warehouseId),
  );
  // For Admin/IT_ADMIN with INVENTORY_PRICE_WRITE, fall back to all
  // ingredients if branch has no warehouses
  const canEditPrice = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_PRICE_WRITE,
  );
  const effectiveBranchIngredients =
    branchIngredients.length > 0 || !canEditPrice
      ? branchIngredients
      : state.ingredients;
  const branchPurchaseOrders = state.purchaseOrders.filter(
    (p) => p.branchId === state.activeBranchId,
  );
  const branchStocktakeHistory = state.stocktakeHistory.filter(
    (r) => r.branchId === state.activeBranchId,
  );
  const branchWasteRecords = (state.wasteRecords ?? []).filter(
    (r) => r.branchId === state.activeBranchId,
  );

  const supplierSkusByIng = new Map<string, string[]>();
  for (const mapping of state.supplierSkus ?? []) {
    const existing = supplierSkusByIng.get(mapping.ingredientId) ?? [];
    existing.push(mapping.supplierSku.toLowerCase());
    supplierSkusByIng.set(mapping.ingredientId, existing);
  }
  const barIngredientIds = new Set<string>();
  for (const dish of state.menuItems) {
    if (dish.station === "BAR") {
      for (const bom of dish.bom) {
        barIngredientIds.add(bom.ingredientId);
      }
    }
  }
  const barCategories = new Set([
    "pha chế",
    "trái cây",
    "đồ uống",
    "beverage",
    "bar",
  ]);
  const scopedBranchIngredients: readonly Ingredient[] =
    selectedWarehouseId === "ALL"
      ? branchIngredients
      : branchIngredients.filter((ing) => {
          const isBar =
            barIngredientIds.has(ing.id) ||
            barCategories.has((ing.category ?? "").trim().toLowerCase());
          return selectedWarehouseId === "BAR" ? isBar : !isBar;
        });

  const visibleIngredients = scopedBranchIngredients.filter((i) => {
    const q = query.trim().toLowerCase();
    if (q.length === 0) {
      return true;
    }
    if (
      i.name.toLowerCase().includes(q) ||
      (i.sku ?? "").toLowerCase().includes(q)
    ) {
      return true;
    }
    return (supplierSkusByIng.get(i.id) ?? []).some((s) => s.includes(q));
  });

  const stockGroups = groupIngredientsByCategory(visibleIngredients);
  const stocktakeGroups = groupIngredientsByCategory(branchIngredients);

  const lowStockItems = branchIngredients.filter(
    (i) => computeAvailableStock(i) <= i.minThreshold,
  );

  const pendingQtyByIngredient = new Map<string, number>();
  for (const po of branchPurchaseOrders) {
    if (po.status !== "PENDING") {
      continue;
    }
    for (const line of po.lines) {
      const prev = pendingQtyByIngredient.get(line.ingredientId) ?? 0;
      pendingQtyByIngredient.set(
        line.ingredientId,
        Number((prev + line.orderedQty).toFixed(3)),
      );
    }
  }

  const pendingPoCount = branchPurchaseOrders.filter(
    (p) => p.status === "PENDING",
  ).length;

  const bomDish = state.menuItems.find((m) => m.id === selectedBomMenuId);
  const bomIngredientPool: readonly Ingredient[] =
    branchIngredients.length > 0 ? branchIngredients : state.ingredients;
  const selectedBomIngredient = bomIngredientPool.find(
    (i) => i.id === bomIngId,
  );

  /** Clears one inline validation message from a field error Map. */
  function clearFieldError(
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

  /** Opens Create Ingredient view with clean, default fields. */
  const procurement = useInventoryProcurement({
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
  });
  function handleSaveBomLine(): void {
    if (!bomDish) {
      return;
    }
    const nextErrors = new Map<string, string>();
    const ing = bomIngredientPool.find((i) => i.id === bomIngId);
    if (!ing) {
      nextErrors.set("ingId", "Vui lòng chọn nguyên liệu cần định mức.");
    }
    const qtyVal = Number(bomQty);
    if (bomQty.trim().length === 0 || Number.isNaN(qtyVal) || qtyVal <= 0) {
      nextErrors.set("qty", "Vui lòng nhập định lượng hợp lệ (> 0).");
    }
    if (nextErrors.size > 0 || !ing) {
      setBomErrors(nextErrors);
      return;
    }
    const filtered = bomDish.bom.filter((b) => b.ingredientId !== ing.id);
    const updatedBom: readonly BomItem[] = [
      ...filtered,
      {
        ingredientId: ing.id,
        ingredientName: ing.name,
        baseQuantity: qtyVal,
        unit: ing.unit,
      },
    ];
    restaurantService.updateMenuBom(bomDish.id, updatedBom);
    setBomErrors(new Map<string, string>());
    setBomModalOpen(false);
    refreshState();
  }

  /** Toggles collapse state for a food group row in either inventory table. */
  function toggleGroupVisibility(
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    groupName: string,
  ): void {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  }

  /** Updates temporary physical stocktake count value for one row. */
  function updateCountInput(ingId: string, val: string): void {
    setCountedInputs((prev) => {
      const next = new Map(prev);
      next.set(ingId, val);
      return next;
    });
  }

  /** Finalizes branch end-of-day stocktake, saving audit report to DB. */
  async function handleFinalizeStocktake(): Promise<void> {
    const parsedMap = new Map<string, number>();
    for (const [k, rawVal] of countedInputs.entries()) {
      const num = Number(rawVal);
      if (!Number.isNaN(num) && rawVal.trim().length > 0) {
        parsedMap.set(k, num);
      }
    }
    const res = await restaurantService.finalizeEndOfDayStocktake(
      parsedMap,
      state.activeBranchId,
      currentUser.fullName,
    );
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setCountedInputs(new Map<string, string>());
    toast.success(res.message);
  }

  const draftPoTotal = poDraftLines.reduce((sum, row) => {
    const qty = Number(row.orderedQty);
    const cost = Number(row.unitCost);
    if (Number.isNaN(qty) || Number.isNaN(cost) || qty <= 0 || cost < 0) {
      return sum;
    }
    return sum + qty * cost;
  }, 0);

  const receiptActualTotal = receivePoTarget
    ? receivePoTarget.lines.reduce((sum, line) => {
        const rawVal = (receiptInputs.get(line.ingredientId) ?? "").trim();
        const counted = Number(rawVal);
        if (rawVal.length === 0 || Number.isNaN(counted) || counted < 0) {
          return sum;
        }
        return sum + counted * line.unitCost;
      }, 0)
    : 0;

  return {
    state,
    selectedWarehouseId,
    setSelectedWarehouseId,
    newIngSku,
    setNewIngSku,
    currentUser,
    refreshState,
    activeTab,
    setActiveTab,
    query,
    setQuery,
    ingModalOpen,
    setIngModalOpen,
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
    ingErrors,
    setIngErrors,
    historyModalOpen,
    setHistoryModalOpen,
    collapsedStockGroups,
    setCollapsedStockGroups,
    collapsedGroups,
    setCollapsedGroups,
    supModalOpen,
    setSupModalOpen,
    supName,
    setSupName,
    supPhone,
    setSupPhone,
    supCategory,
    setSupCategory,
    supContract,
    setSupContract,
    supErrors,
    setSupErrors,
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
    selectedBomMenuId,
    bomModalOpen,
    setBomModalOpen,
    bomIngId,
    setBomIngId,
    bomQty,
    setBomQty,
    bomEditingExisting,
    bomErrors,
    setBomErrors,
    countedInputs,
    activeBranch,
    branchWarehouses,
    branchIngredients,
    effectiveBranchIngredients,
    branchPurchaseOrders,
    branchStocktakeHistory,
    branchWasteRecords,
    visibleIngredients,
    stockGroups,
    stocktakeGroups,
    lowStockItems,
    pendingQtyByIngredient,
    pendingPoCount,
    bomDish,
    bomIngredientPool,
    selectedBomIngredient,
    clearFieldError,
    ...procurement,
    handleSaveBomLine,
    toggleGroupVisibility,
    updateCountInput,
    handleFinalizeStocktake,
    draftPoTotal,
    receiptActualTotal,
  };
}

/** Return type of useInventoryController. */
export type InventoryController = ReturnType<typeof useInventoryController>;
