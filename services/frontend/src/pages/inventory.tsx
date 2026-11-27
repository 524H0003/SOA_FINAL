import { AlertTriangle, ArrowRight } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  InlineRow,
  LargeTabsBox,
  PageContainer,
  ScrollRow,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import {
  type CreatePurchaseOrderLineInput,
  computeAvailableStock,
  restaurantService,
} from "@/src/services/RealRestaurantService";
import {
  type BomItem,
  type Ingredient,
  type PurchaseOrder,
  PERMISSIONS,
} from "@/src/types/restaurant";

import { InventoryBomStocktakeSection } from "@/components/inventory/InventoryBomStocktakeSection";
import {
  InventoryCatalogDialogs,
  InventoryIngredientCreateView,
} from "@/components/inventory/InventoryCatalogDialogs";
import {
  InventoryPoDialogs,
} from "@/components/inventory/InventoryPoDialogs";
import { InventoryPoCreateView } from "@/components/inventory/InventoryPoCreateView";
import { InventoryProcurementSection } from "@/components/inventory/InventoryProcurementSection";
import { InventoryStockSection } from "@/components/inventory/InventoryStockSection";
import { InventoryWasteSection } from "@/components/inventory/InventoryWasteSection";
import {
  type PoDraftLine,
  getTodayYmd,
  groupIngredientsByCategory,
} from "@/components/inventory/inventoryHelpers";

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
  const branchPurchaseOrders = state.purchaseOrders.filter(
    (p) => p.branchId === state.activeBranchId,
  );
  const branchStocktakeHistory = state.stocktakeHistory.filter(
    (r) => r.branchId === state.activeBranchId,
  );
  const branchWasteRecords = (state.wasteRecords ?? []).filter(
    (r) => r.branchId === state.activeBranchId,
  );

  const visibleIngredients = branchIngredients.filter((i) => {
    const q = query.trim().toLowerCase();
    return q.length === 0 || i.name.toLowerCase().includes(q);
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
          <Stack gap="lg">
            {lowStockItems.length > 0 ? (
              <Alert variant="destructive">
                <AlertTriangle />
                <AlertTitle>
                  Cảnh báo {lowStockItems.length} nguyên liệu sắp hết tại{" "}
                  {activeBranch?.name ?? "chi nhánh"}
                </AlertTitle>
                <AlertDescription>
                  <InlineRow justify="between">
                    <span>
                      {lowStockItems
                        .map(
                          (i) =>
                            `${i.name} (còn ${computeAvailableStock(i)} ${i.unit})`,
                        )
                        .join(" · ")}
                    </span>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        openCreatePoModal(lowStockItems.map((i) => i.id))
                      }
                    >
                      Lập phiếu đặt hàng ngay
                      <ArrowRight />
                    </Button>
                  </InlineRow>
                </AlertDescription>
              </Alert>
            ) : null}

            <LargeTabsBox>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <ScrollRow>
                  <TabsList>
                    <TabsTrigger value="stock">
                      Tồn kho
                      {lowStockItems.length > 0
                        ? ` (${lowStockItems.length})`
                        : ""}
                    </TabsTrigger>
                    <TabsTrigger value="procurement">
                      Nhập hàng NCC
                      {pendingPoCount > 0 ? ` (${pendingPoCount})` : ""}
                    </TabsTrigger>
                    <TabsTrigger value="waste">Xuất hủy / Hao hụt</TabsTrigger>
                    <TabsTrigger value="stocktake">
                      Kiểm kê cuối ngày
                    </TabsTrigger>
                  </TabsList>
                </ScrollRow>

                <InventoryStockSection
                  query={query}
                  onQueryChange={setQuery}
                  stockGroups={stockGroups}
                  collapsedStockGroups={collapsedStockGroups}
                  onToggleGroup={(name) =>
                    toggleGroupVisibility(setCollapsedStockGroups, name)
                  }
                  pendingQtyByIngredient={pendingQtyByIngredient}
                  onOpenCreateIngredientModal={openCreateIngredientModal}
                  onOpenCreatePoModal={openCreatePoModal}
                />
                <InventoryProcurementSection
                  branchPurchaseOrders={branchPurchaseOrders}
                  suppliers={state.suppliers}
                  onOpenCreateSupplierModal={openCreateSupplierModal}
                  onOpenCreatePoModal={() => openCreatePoModal()}
                  onOpenReceivePoModal={openReceivePoModal}
                  onCancelPo={handleCancelPo}
                />
                <InventoryWasteSection
                  branchIngredients={branchIngredients}
                  wasteRecords={branchWasteRecords}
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
                />
                <InventoryBomStocktakeSection
                  stocktakeGroups={stocktakeGroups}
                  collapsedGroups={collapsedGroups}
                  onToggleGroup={(name) =>
                    toggleGroupVisibility(setCollapsedGroups, name)
                  }
                  countedInputs={countedInputs}
                  onUpdateCountInput={updateCountInput}
                  branchStocktakeHistoryCount={branchStocktakeHistory.length}
                  onOpenHistoryModal={() => setHistoryModalOpen(true)}
                  onFinalizeStocktake={handleFinalizeStocktake}
                />
              </Tabs>
            </LargeTabsBox>
          </Stack>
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
