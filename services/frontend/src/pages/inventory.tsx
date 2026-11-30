import { useState } from "react";

import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import { PageContainer } from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { computeAvailableStock } from "@/src/services/real-service/utils";
import {
  type BomItem,
  type Ingredient,
  PERMISSIONS,
} from "@/src/types/restaurant";

import {
  InventoryCatalogDialogs,
  InventoryIngredientCreateView,
} from "@/components/inventory/InventoryCatalogDialogs";
import { InventoryPoCreateView } from "@/components/inventory/InventoryPoCreateView";
import { InventoryPoDialogs } from "@/components/inventory/InventoryPoDialogs";
import { InventoryTabsWorkspace } from "@/components/inventory/InventoryTabsWorkspace";
import {
  buildPendingQtyMap,
  computeDraftPoTotal,
  computeReceiptActualTotal,
  filterBranchIngredients,
  validateNewIngredientForm,
} from "@/components/inventory/inventoryFormUtils";
import { groupIngredientsByCategory } from "@/components/inventory/inventoryHelpers";
import { useInventoryProcurement } from "@/components/inventory/useInventoryProcurement";

/**
 * Inventory, Procurement (PO & Suppliers), Warehouse, BOM Recipe, and
 * End-of-Day Stocktake console aligned with chain F&B operations.
 */
function InventoryPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const [activeTab, setActiveTab] = useState<string>("stock");
  const [query, setQuery] = useState<string>("");

  const [ingModalOpen, setIngModalOpen] = useState<boolean>(false);
  const [newIngName, setNewIngName] = useState<string>("");
  const [newIngCategory, setNewIngCategory] = useState<string>("");
  const [newIngUnit, setNewIngUnit] = useState<string>("");
  const [newIngShelfLifeHours, setNewIngShelfLifeHours] = useState<string>("");
  const [newIngQty, setNewIngQty] = useState<string>("");
  const [newIngMin, setNewIngMin] = useState<string>("");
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
  const {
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
  } = useInventoryProcurement({
    activeBranchId: state.activeBranchId,
    branchIngredients,
    refreshState,
    onPoCreated: () => setActiveTab("procurement"),
  });
  const branchPurchaseOrders = state.purchaseOrders.filter(
    (p) => p.branchId === state.activeBranchId,
  );
  const branchStocktakeHistory = state.stocktakeHistory.filter(
    (r) => r.branchId === state.activeBranchId,
  );
  const branchWasteRecords = (state.wasteRecords ?? []).filter(
    (r) => r.branchId === state.activeBranchId,
  );

  const visibleIngredients = filterBranchIngredients(branchIngredients, query);
  const stockGroups = groupIngredientsByCategory(visibleIngredients);
  const stocktakeGroups = groupIngredientsByCategory(branchIngredients);

  const lowStockItems = branchIngredients.filter(
    (i) => computeAvailableStock(i) <= i.minThreshold,
  );
  const pendingQtyByIngredient = buildPendingQtyMap(branchPurchaseOrders);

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
  async function handleCreateIngredient(): Promise<void> {
    const resolvedWh = branchWarehouses[0]?.id ?? "";
    const { errors, qtyNum, minNum, shelfLifeNum } = validateNewIngredientForm({
      name: newIngName,
      category: newIngCategory,
      resolvedWarehouseId: resolvedWh,
      unit: newIngUnit,
      shelfLifeHours: newIngShelfLifeHours,
      qty: newIngQty,
      min: newIngMin,
      primaryExpiry: newIngPrimaryExpiry,
    });
    if (errors.size > 0) {
      setIngErrors(errors);
      return;
    }

    const res = await restaurantService.addIngredient({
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

  /** Adds or updates an ingredient entry inside dish BOM recipe. */
  async function handleSaveBomLine(): Promise<void> {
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
    await restaurantService.updateMenuBom(bomDish.id, updatedBom);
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

  const draftPoTotal = computeDraftPoTotal(poDraftLines);
  const receiptActualTotal = computeReceiptActualTotal(
    receivePoTarget,
    receiptInputs,
  );

  return (
    <BackofficeLayout
      sectionTitle="Quản lý Kho"
      requiredBit={PERMISSIONS.INVENTORY_MAN}
    >
      <PageContainer>
        {poModalOpen ? (
          <InventoryPoCreateView
            activeBranchName={activeBranch?.name ?? ""}
            suppliers={state.suppliers}
            branchIngredients={branchIngredients}
            clearFieldError={clearFieldError}
            poSupplierId={poSupplierId}
            setPoSupplierId={setPoSupplierId}
            poNote={poNote}
            setPoNote={setPoNote}
            poOrderDate={poOrderDate}
            setPoOrderDate={setPoOrderDate}
            poExpectedDate={poExpectedDate}
            setPoExpectedDate={setPoExpectedDate}
            poDraftLines={poDraftLines}
            onAddPoDraftRow={handleAddPoDraftRow}
            onUpdatePoDraftLine={updatePoDraftLine}
            onRemovePoDraftRow={handleRemovePoDraftRow}
            draftPoTotal={draftPoTotal}
            poErrors={poErrors}
            setPoErrors={setPoErrors}
            onCancel={() => setPoModalOpen(false)}
            onSubmitPurchaseOrder={handleSubmitPurchaseOrder}
          />
        ) : ingModalOpen ? (
          <InventoryIngredientCreateView
            activeBranchName={activeBranch?.name ?? ""}
            clearFieldError={clearFieldError}
            newIngName={newIngName}
            setNewIngName={setNewIngName}
            newIngCategory={newIngCategory}
            setNewIngCategory={setNewIngCategory}
            newIngUnit={newIngUnit}
            setNewIngUnit={setNewIngUnit}
            newIngShelfLifeHours={newIngShelfLifeHours}
            setNewIngShelfLifeHours={setNewIngShelfLifeHours}
            newIngQty={newIngQty}
            setNewIngQty={setNewIngQty}
            newIngMin={newIngMin}
            setNewIngMin={setNewIngMin}
            newIngPrimaryExpiry={newIngPrimaryExpiry}
            setNewIngPrimaryExpiry={setNewIngPrimaryExpiry}
            ingErrors={ingErrors}
            setIngErrors={setIngErrors}
            onCancel={() => setIngModalOpen(false)}
            onCreateIngredient={handleCreateIngredient}
          />
        ) : (
          <InventoryTabsWorkspace
            activeBranchName={activeBranch?.name ?? ""}
            lowStockItems={lowStockItems}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            pendingPoCount={pendingPoCount}
            query={query}
            onQueryChange={setQuery}
            stockGroups={stockGroups}
            collapsedStockGroups={collapsedStockGroups}
            onToggleStockGroup={(name) =>
              toggleGroupVisibility(setCollapsedStockGroups, name)
            }
            pendingQtyByIngredient={pendingQtyByIngredient}
            onOpenCreateIngredientModal={openCreateIngredientModal}
            onOpenCreatePoModal={openCreatePoModal}
            branchPurchaseOrders={branchPurchaseOrders}
            suppliers={state.suppliers}
            onOpenCreateSupplierModal={openCreateSupplierModal}
            onOpenReceivePoModal={openReceivePoModal}
            onCancelPo={(poId) => void handleCancelPo(poId)}
            branchIngredients={branchIngredients}
            branchWasteRecords={branchWasteRecords}
            onRecordWaste={async (payload) => {
              const res = await restaurantService.recordWasteDisposal({
                branchId: state.activeBranchId,
                ingredientId: payload.ingredientId,
                quantity: payload.quantity,
                reasonCategory: payload.reasonCategory,
                reasonDetail: payload.reasonDetail,
                staffName: currentUser?.fullName ?? "Quản lý Kho",
              });
              if (!res.ok) {
                toast.error(res.message);
                return false;
              }
              toast.success(res.message);
              refreshState();
              return true;
            }}
            stocktakeGroups={stocktakeGroups}
            collapsedGroups={collapsedGroups}
            onToggleStocktakeGroup={(name) =>
              toggleGroupVisibility(setCollapsedGroups, name)
            }
            countedInputs={countedInputs}
            onUpdateCountInput={updateCountInput}
            branchStocktakeHistoryCount={branchStocktakeHistory.length}
            onOpenHistoryModal={() => setHistoryModalOpen(true)}
            onFinalizeStocktake={() => void handleFinalizeStocktake()}
          />
        )}
      </PageContainer>

      <InventoryCatalogDialogs
        activeBranchName={activeBranch?.name ?? ""}
        clearFieldError={clearFieldError}
        supModalOpen={supModalOpen}
        setSupModalOpen={setSupModalOpen}
        supName={supName}
        setSupName={setSupName}
        supContract={supContract}
        setSupContract={setSupContract}
        supPhone={supPhone}
        setSupPhone={setSupPhone}
        supCategory={supCategory}
        setSupCategory={setSupCategory}
        supErrors={supErrors}
        setSupErrors={setSupErrors}
        onCreateSupplier={handleCreateSupplier}
        bomModalOpen={bomModalOpen}
        setBomModalOpen={setBomModalOpen}
        bomDish={bomDish}
        bomIngId={bomIngId}
        setBomIngId={setBomIngId}
        bomEditingExisting={bomEditingExisting}
        selectedBomIngredient={selectedBomIngredient}
        bomIngredientPool={bomIngredientPool}
        bomQty={bomQty}
        setBomQty={setBomQty}
        bomErrors={bomErrors}
        setBomErrors={setBomErrors}
        onSaveBomLine={handleSaveBomLine}
        historyModalOpen={historyModalOpen}
        setHistoryModalOpen={setHistoryModalOpen}
        branchStocktakeHistory={branchStocktakeHistory}
      />

      <InventoryPoDialogs
        branchIngredients={branchIngredients}
        receivePoTarget={receivePoTarget}
        setReceivePoTarget={setReceivePoTarget}
        receiptInputs={receiptInputs}
        onUpdateReceiptInput={updateReceiptInput}
        receiptExpiries={receiptExpiries}
        onUpdateReceiptExpiry={updateReceiptExpiry}
        receiptActualTotal={receiptActualTotal}
        onConfirmReceivePo={handleConfirmReceivePo}
      />
    </BackofficeLayout>
  );
}

export default InventoryPage;
