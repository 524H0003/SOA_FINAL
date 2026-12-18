/**
 * Aggregated restaurant service singleton exposing all domain services.
 * Replaces the former RealRestaurantService orchestrator.
 */

import type { ItemModifier } from "@/src/types/restaurant";
import { AuthService } from "./real-service/AuthService";
import { BranchService } from "./real-service/BranchService";
import { CalculationService } from "./real-service/CalculationService";
import { InventoryExtendedService } from "./real-service/InventoryExtendedService";
import { InventoryService } from "./real-service/InventoryService";
import { MenuService } from "./real-service/MenuService";
import { OrderService } from "./real-service/OrderService";
import { PortalService } from "./real-service/PortalService";
import { PromotionService } from "./real-service/PromotionService";
import { ShelfLifeService } from "./real-service/ShelfLifeService";
import { StateLoaderService } from "./real-service/StateLoaderService";
import { TableService } from "./real-service/TableService";
import { UserService } from "./real-service/UserService";

const stateLoader = new StateLoaderService();
const authService = new AuthService();
const branchService = new BranchService();
const calculationService = new CalculationService();
const inventoryService = new InventoryService();
const inventoryExtendedService = new InventoryExtendedService();
const menuService = new MenuService();
const orderService = new OrderService();
const portalService = new PortalService();
const promotionService = new PromotionService();
const shelfLifeService = new ShelfLifeService();
const tableService = new TableService();
const userService = new UserService();

/** Aggregated service exposing all domain operations. */
export const restaurantService = {
  // State
  getState: () => stateLoader.getCachedState(),
  syncState: (branchId?: string, userBitmask?: number) =>
    stateLoader.syncFromBackend(branchId, userBitmask),
  syncPublicState: (branchId?: string) =>
    stateLoader.syncPublicFromBackend(branchId),
  setActiveBranch: (branchId: string) => stateLoader.setActiveBranch(branchId),

  // Auth
  login: (email: string, password: string) =>
    authService.login(email, password),
  verifyCurrentSession: () => authService.verifyCurrentSession(),
  logout: () => authService.logout(),

  // Table
  resolveSessionByQrToken: (token: string) =>
    tableService.resolveSessionByQrToken(token),
  openTableSession: (tableId: string) => tableService.openTableSession(tableId),
  closeTableSession: (tableId: string) =>
    tableService.closeTableSession(tableId),
  cancelTableReservation: (tableId: string) =>
    tableService.cancelTableReservation(tableId),
  addDiningTable: (
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ) => tableService.addDiningTable(branchId, tableNumber, areaName, capacity),
  updateDiningTable: (
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ) => tableService.updateDiningTable(tableId, payload),
  deleteDiningTable: (tableId: string) =>
    tableService.deleteDiningTable(tableId),
  renameTableArea: (
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ) => tableService.renameTableArea(branchId, oldAreaName, newAreaName),

  // Order
  placeOrder: (params: Parameters<typeof orderService.placeOrder>[0]) =>
    orderService.placeOrder(params),
  cancelOrder: (orderId: string) => orderService.cancelOrder(orderId),
  advanceKitchenOrder: (orderId: string) =>
    orderService.advanceKitchenOrder(orderId),
  toggleOrderLineReady: (orderId: string, lineIndex: number) =>
    orderService.toggleOrderLineReady(orderId, lineIndex),
  paySingleOrder: (
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    tipAmount: number = 0,
  ) => orderService.paySingleOrder(orderId, method, tipAmount),
  paySessionOrders: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
    cashReceived?: number,
  ) =>
    orderService.paySessionOrders(
      sessionId,
      method,
      voucherCode,
      tipAmount,
      cashReceived,
    ),
  settleAndCloseSession: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
    cashReceived?: number,
  ) =>
    orderService.settleAndCloseSession(
      sessionId,
      method,
      voucherCode,
      tipAmount,
      cashReceived,
    ),
  createServiceCall: (
    branchId: string,
    tableNumber: string,
    requestType: string,
  ) => orderService.createServiceCall(branchId, tableNumber, requestType),
  resolveServiceCall: (callId: string) =>
    orderService.resolveServiceCall(callId),
  deliverOrderLines: (orderId: string, lineIndex?: number) =>
    orderService.deliverOrderLines(orderId, lineIndex),

  // Menu
  toggleMenuItemAvailability: (menuId: string) =>
    menuService.toggleMenuItemAvailability(menuId),
  upsertMenuItem: (payload: Parameters<typeof menuService.upsertMenuItem>[0]) =>
    menuService.upsertMenuItem(payload),
  deleteMenuItem: (menuId: string) => menuService.deleteMenuItem(menuId),
  updateMenuBom: (
    menuId: string,
    bom: Parameters<typeof menuService.updateMenuBom>[1],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ) => menuService.updateMenuBom(menuId, bom, recipeSteps, modifiers),

  // Inventory
  receiveStockBatch: (ingredientId: string, addedQuantity: number) =>
    inventoryService.receiveStockBatch(ingredientId, addedQuantity),
  addIngredient: (
    payload: Parameters<typeof inventoryService.addIngredient>[0],
  ) => inventoryService.addIngredient(payload),
  updateIngredientPrice: (ingredientId: string, unitCost: number) =>
    inventoryService.updateIngredientPrice(ingredientId, unitCost),
  addWarehouse: (
    branchId: string,
    name: string,
    warehouseType?: "MAIN" | "ZONE",
    parentWarehouseId?: string | null,
    isDefault?: boolean,
  ) =>
    inventoryService.addWarehouse(
      branchId,
      name,
      warehouseType,
      parentWarehouseId,
      isDefault,
    ),
  deleteWarehouse: (warehouseId: string) =>
    inventoryService.deleteWarehouse(warehouseId),
  addSupplier: (payload: Parameters<typeof inventoryService.addSupplier>[0]) =>
    inventoryService.addSupplier(payload),
  updateSupplier: (
    supplierId: string,
    payload: Parameters<typeof inventoryService.updateSupplier>[1],
  ) => inventoryService.updateSupplier(supplierId, payload),
  listSupplierSkus: (supplierId: string) =>
    inventoryService.listSupplierSkus(supplierId),
  upsertSupplierSku: (
    supplierId: string,
    payload: Parameters<typeof inventoryService.upsertSupplierSku>[1],
  ) => inventoryService.upsertSupplierSku(supplierId, payload),
  createPurchaseOrder: (
    payload: Parameters<typeof inventoryService.createPurchaseOrder>[0],
  ) => inventoryService.createPurchaseOrder(payload),
  receivePurchaseOrder: (
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ) => inventoryService.receivePurchaseOrder(poId, receivedMap, expiryDatesMap),
  cancelPurchaseOrder: (poId: string) =>
    inventoryService.cancelPurchaseOrder(poId),
  finalizeEndOfDayStocktake: (
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ) =>
    inventoryService.finalizeEndOfDayStocktake(countedMap, branchId, closedBy),
  pullStocktakeSummary: (
    branchId: string,
    existingStocktakeId?: string,
    mode?: "all" | "receipts" | "exports",
  ) =>
    inventoryExtendedService.pullStocktakeSummary(
      branchId,
      existingStocktakeId,
      mode,
    ),
  resetStocktakeShrinkage: (stocktakeId: string, reason: string) =>
    inventoryExtendedService.resetStocktakeShrinkage(stocktakeId, reason),
  listShrinkageAudits: (stocktakeId: string) =>
    inventoryExtendedService.listShrinkageAudits(stocktakeId),
  getMonthlyShrinkageSummary: (branchId: string) =>
    inventoryExtendedService.getMonthlyShrinkageSummary(branchId),
  resetMonthlyShrinkage: (branchId: string, reason: string) =>
    inventoryExtendedService.resetMonthlyShrinkage(branchId, reason),
  refreshShiftAvailability: (branchId: string, syncMenu?: boolean) =>
    inventoryExtendedService.refreshShiftAvailability(branchId, syncMenu),
  createStockTransfer: (
    data: Parameters<typeof inventoryExtendedService.createStockTransfer>[0],
  ) => inventoryExtendedService.createStockTransfer(data),
  completeStockTransfer: (transferId: string) =>
    inventoryExtendedService.completeStockTransfer(transferId),
  shipStockTransfer: (transferId: string) =>
    inventoryExtendedService.shipStockTransfer(transferId),
  receiveStockTransfer: (transferId: string) =>
    inventoryExtendedService.receiveStockTransfer(transferId),
  listStockTransfers: (
    params?: Parameters<typeof inventoryExtendedService.listStockTransfers>[0],
  ) => inventoryExtendedService.listStockTransfers(params),
  getStockTransfer: (transferId: string) =>
    inventoryExtendedService.getStockTransfer(transferId),
  getOrderTraceability: (orderId: string) =>
    inventoryExtendedService.getOrderTraceability(orderId),

  // Promotion
  createVoucher: (
    payload: Parameters<typeof promotionService.createVoucher>[0],
  ) => promotionService.createVoucher(payload),
  upsertVoucher: (
    payload: Parameters<typeof promotionService.upsertVoucher>[0],
  ) => promotionService.upsertVoucher(payload),
  deleteVoucher: (code: string) => promotionService.deleteVoucher(code),
  toggleVoucher: (code: string) => promotionService.toggleVoucher(code),
  getRevenueCostMatrix: (branchId: string, from: string, to: string) =>
    promotionService.getRevenueCostMatrix(branchId, from, to),
  getTipPool: (branchId?: string, from?: string, to?: string) =>
    promotionService.getTipPool(branchId, from, to),

  // User
  createUserAccount: (
    payload: Parameters<typeof userService.createUserAccount>[0],
  ) => userService.createUserAccount(payload),
  updateUserRbac: (
    userId: string,
    role: Parameters<typeof userService.updateUserRbac>[1],
    bitmask: number,
    status: Parameters<typeof userService.updateUserRbac>[3],
    newPassword?: string,
  ) => userService.updateUserRbac(userId, role, bitmask, status, newPassword),
  deleteUserAccount: (userId: string) => userService.deleteUserAccount(userId),

  // Shelf life
  updateIngredientShelfLifeRule: (
    ...args: Parameters<typeof shelfLifeService.updateIngredientShelfLifeRule>
  ) => shelfLifeService.updateIngredientShelfLifeRule(...args),
  updateLabelTemplateConfig: (
    config: Parameters<typeof shelfLifeService.updateLabelTemplateConfig>[0],
  ) => shelfLifeService.updateLabelTemplateConfig(config),
  upsertPrepTemplate: (
    payload: Parameters<typeof shelfLifeService.upsertPrepTemplate>[0],
  ) => shelfLifeService.upsertPrepTemplate(payload),
  openIngredientPackage: (
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) =>
    shelfLifeService.openIngredientPackage(
      ingredientId,
      batchQtyLabel,
      deductStockQty,
      staffName,
    ),
  createPrepBatchLabel: (
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) =>
    shelfLifeService.createPrepBatchLabel(
      templateId,
      batchQtyLabel,
      deductStockQty,
      staffName,
    ),
  reportLabelForDisposal: (labelId: string, disposalNote: string) =>
    shelfLifeService.reportLabelForDisposal(labelId, disposalNote),
  approveLabelDisposal: (labelId: string, managerName: string) =>
    shelfLifeService.approveLabelDisposal(labelId, managerName),
  recordWasteDisposal: (
    payload: Parameters<typeof shelfLifeService.recordWasteDisposal>[0],
  ) => shelfLifeService.recordWasteDisposal(payload),
  submitCustomerReview: (
    payload: Parameters<typeof shelfLifeService.submitCustomerReview>[0],
  ) => shelfLifeService.submitCustomerReview(payload),
  cancelShelfLifeLabelByAdmin: (labelId: string, adminName: string) =>
    shelfLifeService.cancelShelfLifeLabelByAdmin(labelId, adminName),

  // Branch
  addBranch: (name: string, address: string, phone: string) =>
    branchService.addBranch(name, address, phone),
  toggleBranchActive: (branchId: string) =>
    branchService.toggleBranchActive(branchId),
  deleteBranch: (branchId: string) => branchService.deleteBranch(branchId),

  // Calculation
  evaluateVoucher: (
    ...args: Parameters<typeof calculationService.evaluateVoucher>
  ) => calculationService.evaluateVoucher(...args),
  computeBomMap: (
    lines: Parameters<typeof calculationService.computeBomMap>[0],
    menuItems: Parameters<typeof calculationService.computeBomMap>[1],
  ) => calculationService.computeBomMap(lines, menuItems),
  resolveBranchBomMap: (
    ...args: Parameters<typeof calculationService.resolveBranchBomMap>
  ) => calculationService.resolveBranchBomMap(...args),

  // Portal
  savePortalConfig: (
    config: Parameters<typeof portalService.savePortalConfig>[0],
  ) => portalService.savePortalConfig(config),
};

export type { ResolvedQrSession } from "./real-service/types";
export type {
  PlaceOrderParams,
  UpsertMenuItemPayload,
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  CreatePurchaseOrderLineInput,
  CreateUserPayload,
  CreateVoucherPayload,
  VoucherEvalResult,
} from "./real-service/types";
export type {
  ApiDailyMatrixRow,
  ApiRevenueCostMatrix,
  ApiTipPool,
} from "./real-service/types";
