import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  LargeTabsBox,
  PageContainer,
  ScrollRow,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/MockRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

import { InventoryBomStocktakeSection } from "@/src/components/inventory/InventoryBomStocktakeSection";
import {
  InventoryCatalogDialogs,
  InventoryIngredientCreateView,
} from "@/src/components/inventory/InventoryCatalogDialogs";
import { InventoryIngredientPriceSection } from "@/src/components/inventory/InventoryIngredientPriceSection";
import {
  InventoryPoCreateView,
  InventoryPoDialogs,
} from "@/src/components/inventory/InventoryPoDialogs";
import { InventoryProcurementSection } from "@/src/components/inventory/InventoryProcurementSection";
import { InventoryStockSection } from "@/src/components/inventory/InventoryStockSection";
import { InventoryWasteSection } from "@/src/components/inventory/InventoryWasteSection";
import { type InventoryController } from "./useInventoryController";

/** Main inventory management tabs and dialogs view. */
export function InventoryMainView({
  ctrl,
}: {
  /** Controller supplying state and handlers. */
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
    branchIngredients,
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
                    <TabsTrigger value="prices">Bảng giá NVL</TabsTrigger>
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
                  onRecordWaste={(payload) => {
                    const res = restaurantService.recordWasteDisposal({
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
                <InventoryIngredientPriceSection
                  branchIngredients={branchIngredients}
                  purchaseOrders={branchPurchaseOrders}
                  priceLogs={(state.ingredientPriceLogs ?? []).filter(
                    (l) => l.branchId === state.activeBranchId,
                  )}
                  canEditPrice={
                    currentUser
                      ? hasBitPermission(
                          currentUser.bitmask,
                          PERMISSIONS.USER_WRITE,
                        )
                      : false
                  }
                  onUpdatePrice={(payload) => {
                    const res = restaurantService.updateIngredientPrice({
                      branchId: state.activeBranchId,
                      ingredientId: payload.ingredientId,
                      oldUnitCost: payload.oldUnitCost,
                      newUnitCost: payload.newUnitCost,
                      reason: payload.reason,
                      updatedBy: currentUser?.fullName ?? "Quản trị HTTT",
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
