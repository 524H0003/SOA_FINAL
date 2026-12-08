/**
 * Hook wrapping RealRestaurantService domain operations with automatic backend
 * state resynchronization after successful mutations.
 */

import { useCallback, useMemo } from "react";

import { restaurantService } from "@/src/services/restaurantService";
import type { OperationResult } from "@/src/types/restaurant";
import type { RestaurantOperations } from "./RestaurantContextTypes";

/** Builds memoized async operation wrappers bound to a state refresh callback. */
export function useRestaurantOperations(
  refreshState: () => void,
): RestaurantOperations {
  const wrap = useCallback(
    async <T>(
      operation: () => Promise<OperationResult<T>>,
    ): Promise<OperationResult<T>> => {
      const result = await operation();
      if (result.ok) {
        refreshState();
      }
      return result;
    },
    [refreshState],
  );

  const wrapVoid = useCallback(
    async (operation: () => Promise<void>): Promise<void> => {
      await operation();
      refreshState();
    },
    [refreshState],
  );

  return useMemo<RestaurantOperations>(
    () => ({
      openTableSession: (tableId) =>
        wrap(() => restaurantService.openTableSession(tableId)),
      closeTableSession: (tableId) =>
        wrap(() => restaurantService.closeTableSession(tableId)),
      cancelTableReservation: (tableId) =>
        wrap(() => restaurantService.cancelTableReservation(tableId)),
      addDiningTable: (branchId, tableNumber, areaName, capacity) =>
        wrap(() =>
          restaurantService.addDiningTable(
            branchId,
            tableNumber,
            areaName,
            capacity,
          ),
        ),
      updateDiningTable: (tableId, payload) =>
        wrap(() => restaurantService.updateDiningTable(tableId, payload)),
      deleteDiningTable: (tableId) =>
        wrap(() => restaurantService.deleteDiningTable(tableId)),
      renameTableArea: (branchId, oldAreaName, newAreaName) =>
        wrap(() =>
          restaurantService.renameTableArea(branchId, oldAreaName, newAreaName),
        ),
      placeOrder: (params) => wrap(() => restaurantService.placeOrder(params)),
      cancelOrder: (orderId) =>
        wrap(() => restaurantService.cancelOrder(orderId)),
      advanceKitchenOrder: (orderId) =>
        wrap(() => restaurantService.advanceKitchenOrder(orderId)),
      toggleOrderLineReady: (orderId, lineIndex) =>
        wrap(() => restaurantService.toggleOrderLineReady(orderId, lineIndex)),
      paySingleOrder: (orderId, method, tipAmount = 0) =>
        wrap(() =>
          restaurantService.paySingleOrder(orderId, method, tipAmount),
        ),
      paySessionOrders: (sessionId, method, voucherCode, tipAmount = 0) =>
        wrap(() =>
          restaurantService.paySessionOrders(
            sessionId,
            method,
            voucherCode,
            tipAmount,
          ),
        ),
      settleAndCloseSession: (sessionId, method, voucherCode, tipAmount = 0) =>
        wrap(() =>
          restaurantService.settleAndCloseSession(
            sessionId,
            method,
            voucherCode,
            tipAmount,
          ),
        ),
      createServiceCall: (branchId, tableNumber, requestType) =>
        wrap(() =>
          restaurantService.createServiceCall(
            branchId,
            tableNumber,
            requestType,
          ),
        ),
      resolveServiceCall: (callId) =>
        wrapVoid(() => restaurantService.resolveServiceCall(callId)),
      toggleMenuItemAvailability: (menuId) =>
        wrapVoid(() => restaurantService.toggleMenuItemAvailability(menuId)),
      upsertMenuItem: (payload) =>
        wrap(() => restaurantService.upsertMenuItem(payload)),
      updateMenuBom: (menuId, bom, recipeSteps, modifiers) =>
        wrap(() =>
          restaurantService.updateMenuBom(menuId, bom, recipeSteps, modifiers),
        ),
      addBranch: (name, address, phone) =>
        wrap(() => restaurantService.addBranch(name, address, phone)),
      toggleBranchActive: (branchId) =>
        wrap(() => restaurantService.toggleBranchActive(branchId)),
      deleteBranch: (branchId) =>
        wrap(() => restaurantService.deleteBranch(branchId)),
      receiveStockBatch: (ingredientId, addedQuantity) =>
        wrap(() =>
          restaurantService.receiveStockBatch(ingredientId, addedQuantity),
        ),
      addIngredient: (payload) =>
        wrap(() => restaurantService.addIngredient(payload)),
      updateIngredientPrice: (ingredientId, unitCost) =>
        wrap(() =>
          restaurantService.updateIngredientPrice(ingredientId, unitCost),
        ),
      addWarehouse: (
        branchId,
        name,
        warehouseType = "MAIN",
        parentWarehouseId = null,
        isDefault = false,
      ) =>
        wrap(() =>
          restaurantService.addWarehouse(
            branchId,
            name,
            warehouseType,
            parentWarehouseId,
            isDefault,
          ),
        ),
      addSupplier: (payload) =>
        wrap(() => restaurantService.addSupplier(payload)),
      createPurchaseOrder: (payload) =>
        wrap(() => restaurantService.createPurchaseOrder(payload)),
      receivePurchaseOrder: (poId, receivedMap, expiryDatesMap) =>
        wrap(() =>
          restaurantService.receivePurchaseOrder(
            poId,
            receivedMap,
            expiryDatesMap,
          ),
        ),
      cancelPurchaseOrder: (poId) =>
        wrap(() => restaurantService.cancelPurchaseOrder(poId)),
      finalizeEndOfDayStocktake: (countedMap, branchId, closedBy) =>
        wrap(() =>
          restaurantService.finalizeEndOfDayStocktake(
            countedMap,
            branchId,
            closedBy,
          ),
        ),
      createVoucher: (payload) =>
        wrap(() => restaurantService.createVoucher(payload)),
      upsertVoucher: (payload) =>
        wrap(() => restaurantService.upsertVoucher(payload)),
      deleteVoucher: (code) =>
        wrap(() => restaurantService.deleteVoucher(code)),
      toggleVoucher: (code) =>
        wrapVoid(() => restaurantService.toggleVoucher(code)),
      getRevenueCostMatrix: (branchId, from, to) =>
        restaurantService.getRevenueCostMatrix(branchId, from, to),
      getTipPool: (branchId, from, to) =>
        restaurantService.getTipPool(branchId, from, to),
      createUserAccount: (payload) =>
        wrap(() => restaurantService.createUserAccount(payload)),
      updateUserRbac: (userId, role, bitmask, status) =>
        wrap(() =>
          restaurantService.updateUserRbac(userId, role, bitmask, status),
        ),
      updateIngredientShelfLifeRule: (
        ingredientId,
        openedShelfLifeHours,
        primaryExpiryDate,
        storageCondition,
      ) =>
        wrap(() =>
          restaurantService.updateIngredientShelfLifeRule(
            ingredientId,
            openedShelfLifeHours,
            primaryExpiryDate,
            storageCondition,
          ),
        ),
      updateLabelTemplateConfig: (config) =>
        wrap(() => restaurantService.updateLabelTemplateConfig(config)),
      upsertPrepTemplate: (payload) =>
        wrap(() => restaurantService.upsertPrepTemplate(payload)),
      openIngredientPackage: (
        ingredientId,
        batchQtyLabel,
        deductStockQty,
        staffName,
      ) =>
        wrap(() =>
          restaurantService.openIngredientPackage(
            ingredientId,
            batchQtyLabel,
            deductStockQty,
            staffName,
          ),
        ),
      createPrepBatchLabel: (
        templateId,
        batchQtyLabel,
        deductStockQty,
        staffName,
      ) =>
        wrap(() =>
          restaurantService.createPrepBatchLabel(
            templateId,
            batchQtyLabel,
            deductStockQty,
            staffName,
          ),
        ),
      reportLabelForDisposal: (labelId, disposalNote) =>
        wrap(() =>
          restaurantService.reportLabelForDisposal(labelId, disposalNote),
        ),
      approveLabelDisposal: (labelId, managerName) =>
        wrap(() =>
          restaurantService.approveLabelDisposal(labelId, managerName),
        ),
      cancelShelfLifeLabelByAdmin: (labelId, adminName) =>
        wrap(() =>
          restaurantService.cancelShelfLifeLabelByAdmin(labelId, adminName),
        ),
      recordWasteDisposal: (payload) =>
        wrap(() => restaurantService.recordWasteDisposal(payload)),
      submitCustomerReview: (payload) =>
        wrap(() => restaurantService.submitCustomerReview(payload)),
    }),
    [wrap, wrapVoid],
  );
}
