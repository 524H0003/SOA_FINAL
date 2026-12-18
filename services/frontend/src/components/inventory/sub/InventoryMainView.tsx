import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  LargeTabsBox,
  PageContainer,
  ScrollRow,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

import { InventoryBomStocktakeSection } from "@/src/components/inventory/InventoryBomStocktakeSection";
import {
  InventoryCatalogDialogs,
  InventoryIngredientCreateView,
} from "@/src/components/inventory/InventoryCatalogDialogs";
import { InventoryDailyExportSection } from "@/src/components/inventory/InventoryDailyExportSection";
import { InventoryIngredientPriceSection } from "@/src/components/inventory/InventoryIngredientPriceSection";
import {
  InventoryPoCreateView,
  InventoryPoDialogs,
} from "@/src/components/inventory/InventoryPoDialogs";
import { InventoryProcurementSection } from "@/src/components/inventory/InventoryProcurementSection";
import { InventoryStockSection } from "@/src/components/inventory/InventoryStockSection";
import { InventoryStockTransferSection } from "@/src/components/inventory/InventoryStockTransferSection";
import { InventorySupplierSection } from "@/src/components/inventory/InventorySupplierSection";
import { InventoryWasteSection } from "@/src/components/inventory/InventoryWasteSection";
import { InventoryWarehouseSection } from "@/src/components/inventory/InventoryWarehouseSection";
import { type InventoryController } from "./useInventoryController";

/** Main inventory management tabs and dialogs view. */
export function InventoryMainView({
  ctrl,
}: {
  readonly ctrl: InventoryController;
}): React.JSX.Element {
  const {
    state,
    currentUser,
    refreshState,
    activeTab,
    setActiveTab,
    query,
    setQuery,
    selectedWarehouseId,
    setSelectedWarehouseId,
    ingModalOpen,
    setIngModalOpen,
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
    stockGroups,
    stocktakeGroups,
    lowStockItems,
    pendingQtyByIngredient,
    pendingPoCount,
    bomDish,
    bomIngredientPool,
    selectedBomIngredient,
    clearFieldError,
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
    handleSaveBomLine,
    toggleGroupVisibility,
    updateCountInput,
    handleFinalizeStocktake,
    draftPoTotal,
    receiptActualTotal,
  } = ctrl;
  const hasInventoryMan = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.INVENTORY_MAN,
  );
  const hasPoManage = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.PO_MANAGE,
  );
  const hasSupplierManage = hasBitPermission(
    currentUser?.bitmask ?? 0,
    PERMISSIONS.SUPPLIER_MANAGE,
  );
  return (
    <BackofficeLayout
      sectionTitle={hasInventoryMan ? "Quản lý Kho" : "Bảng giá NVL & NCC"}
      anyOfMask={
        PERMISSIONS.INVENTORY_MAN |
        PERMISSIONS.INVENTORY_PRICE_WRITE |
        PERMISSIONS.SUPPLIER_MANAGE
      }
    >
      <PageContainer>
        {poModalOpen ? (
          <InventoryPoCreateView
            activeBranchName={activeBranch?.name ?? ""}
            suppliers={state.suppliers}
            branchIngredients={branchIngredients}
            supplierSkus={state.supplierSkus ?? []}
            clearFieldError={clearFieldError}
            poSupplierId={poSupplierId}
            setPoSupplierId={handleChangePoSupplier}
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
            newIngSku={newIngSku}
            setNewIngSku={setNewIngSku}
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
            <LargeTabsBox>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <ScrollRow>
                  <TabsList>
                    {hasInventoryMan ? (
                      <>
                        <TabsTrigger value="stock">
                          Tồn kho
                          {lowStockItems.length > 0
                            ? ` (${lowStockItems.length})`
                            : ""}
                        </TabsTrigger>
                        {hasPoManage || hasInventoryMan ? (
                          <TabsTrigger value="procurement">
                            Nhập hàng NCC
                            {pendingPoCount > 0 ? ` (${pendingPoCount})` : ""}
                          </TabsTrigger>
                        ) : null}
                        <TabsTrigger value="waste">
                          Xuất hủy / Hao hụt
                        </TabsTrigger>
                        <TabsTrigger value="warehouse">Quản lý Kho</TabsTrigger>
                        <TabsTrigger value="stock-transfer">
                          Chuyển kho
                        </TabsTrigger>
                        <TabsTrigger value="daily-export">
                          Xuất bán theo ngày
                        </TabsTrigger>
                        <TabsTrigger value="stocktake">
                          Kiểm kê cuối ngày
                        </TabsTrigger>
                      </>
                    ) : null}
                    {hasSupplierManage || hasInventoryMan ? (
                      <TabsTrigger value="suppliers">
                        Nhà cung cấp & SKU
                      </TabsTrigger>
                    ) : null}
                    <TabsTrigger value="prices">Bảng giá NVL</TabsTrigger>
                  </TabsList>
                </ScrollRow>

                {hasInventoryMan ? (
                  <>
                    <InventoryStockSection
                      query={query}
                      onQueryChange={setQuery}
                      stockGroups={stockGroups}
                      warehouses={branchWarehouses}
                      selectedWarehouseId={selectedWarehouseId}
                      onSelectWarehouse={setSelectedWarehouseId}
                      suppliers={state.suppliers}
                      supplierSkus={state.supplierSkus ?? []}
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
                      ingredientSkuById={
                        new Map(
                          branchIngredients.map((i) => [i.id, i.sku ?? ""]),
                        )
                      }
                      canManagePo={hasPoManage}
                      canManageSuppliers={hasSupplierManage}
                      onOpenCreateSupplierModal={openCreateSupplierModal}
                      onOpenCreatePoModal={() => openCreatePoModal()}
                      onOpenReceivePoModal={openReceivePoModal}
                      onCancelPo={handleCancelPo}
                    />
                    <InventoryWasteSection
                      activeBranchId={state.activeBranchId}
                      branchIngredients={branchIngredients}
                      wasteRecords={branchWasteRecords}
                      onRecordWaste={async (payload) => {
                        const res = await restaurantService.recordWasteDisposal(
                          {
                            branchId: state.activeBranchId,
                            ingredientId: payload.ingredientId,
                            quantity: payload.quantity,
                            reasonCategory: payload.reasonCategory,
                            reasonDetail: payload.reasonDetail,
                            staffName: currentUser?.fullName ?? "Quản lý Kho",
                          },
                        );
                        if (!res.ok) {
                          toast.error(res.message);
                          return false;
                        }
                        toast.success(res.message);
                        refreshState();
                        return true;
                      }}
                    />
                  </>
                ) : null}
                {hasSupplierManage || hasInventoryMan ? (
                  <InventorySupplierSection
                    suppliers={state.suppliers}
                    ingredients={effectiveBranchIngredients}
                    canManageSuppliers={hasSupplierManage}
                    onOpenCreateSupplierModal={openCreateSupplierModal}
                    onRefresh={refreshState}
                  />
                ) : null}
                <InventoryIngredientPriceSection
                  branchIngredients={effectiveBranchIngredients}
                  purchaseOrders={branchPurchaseOrders}
                  priceLogs={(state.ingredientPriceLogs ?? []).filter(
                    (l) => l.branchId === state.activeBranchId,
                  )}
                  canEditPrice={
                    currentUser
                      ? hasBitPermission(
                          currentUser.bitmask,
                          PERMISSIONS.INVENTORY_PRICE_WRITE,
                        )
                      : false
                  }
                  onUpdatePrice={async (payload) => {
                    const res = await restaurantService.updateIngredientPrice(
                      payload.ingredientId,
                      payload.newUnitCost,
                    );
                    if (!res.ok) {
                      toast.error(res.message);
                      return false;
                    }
                    toast.success(res.message);
                    refreshState();
                    return true;
                  }}
                />
                {hasInventoryMan ? (
                  <>
                    <TabsContent value="warehouse">
                      <InventoryWarehouseSection
                        warehouses={branchWarehouses}
                        warehouseStocks={state.warehouseStocks ?? []}
                        stockTransfers={state.stockTransfers ?? []}
                        branchId={state.activeBranchId}
                        currentUser={currentUser}
                        onRefresh={refreshState}
                      />
                    </TabsContent>
                    <TabsContent value="stock-transfer">
                      <InventoryStockTransferSection
                        warehouses={branchWarehouses}
                        ingredients={branchIngredients}
                        stockTransfers={state.stockTransfers ?? []}
                        currentUser={currentUser}
                        onRefresh={refreshState}
                      />
                    </TabsContent>
                    <InventoryBomStocktakeSection
                      activeBranchId={state.activeBranchId}
                      branchStocktakes={branchStocktakeHistory}
                      suppliers={state.suppliers}
                      supplierSkus={state.supplierSkus ?? []}
                      onRefresh={refreshState}
                      stocktakeGroups={stocktakeGroups}
                      collapsedGroups={collapsedGroups}
                      onToggleGroup={(name) =>
                        toggleGroupVisibility(setCollapsedGroups, name)
                      }
                      countedInputs={countedInputs}
                      onUpdateCountInput={updateCountInput}
                      branchStocktakeHistoryCount={
                        branchStocktakeHistory.length
                      }
                      onOpenHistoryModal={() => setHistoryModalOpen(true)}
                      onFinalizeStocktake={handleFinalizeStocktake}
                    />
                  </>
                ) : null}
                <InventoryDailyExportSection
                  activeBranchId={state.activeBranchId}
                  menuItems={state.menuItems}
                  ingredients={state.ingredients}
                  purchaseOrders={state.purchaseOrders}
                  orders={state.orders}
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
