/**
 * Real Restaurant Service. Replaces MockRestaurantService with backend API
 * calls. Maintains the same interface for seamless migration.
 *
 * This file is now a thin orchestrator that delegates to specialized services.
 */

import { apiClient } from "./api";
import { MockRestaurantService } from "./MockRestaurantService";
import type { RestaurantState } from "@/src/types/restaurant";

import { TableService } from "./real-service/TableService";
import { OrderService } from "./real-service/OrderService";
import { MenuService } from "./real-service/MenuService";
import { InventoryService } from "./real-service/InventoryService";
import { PromotionService } from "./real-service/PromotionService";
import { UserService } from "./real-service/UserService";
import { ShelfLifeService } from "./real-service/ShelfLifeService";
import { BranchService } from "./real-service/BranchService";
import { CalculationService } from "./real-service/CalculationService";

import type {
  PlaceOrderParams,
  UpsertMenuItemPayload,
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  CreateVoucherPayload,
  CreateUserPayload,
  VoucherEvalResult,
  ResolvedQrSession,
} from "./real-service/types";

import type {
  AccountStatus,
  BomItem,
  Branch,
  CustomerReview,
  DiningTable,
  Ingredient,
  ItemModifier,
  LabelTemplateConfig,
  MenuItem,
  OperationResult,
  OrderLine,
  OrderRecord,
  PrepTemplate,
  PurchaseOrder,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  UserAccount,
  UserRole,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
} from "@/src/types/restaurant";

/** Re-export types for backward compatibility. */
export type {
  PlaceOrderParams,
  UpsertMenuItemPayload,
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  CreateVoucherPayload,
  CreateUserPayload,
  VoucherEvalResult,
  ResolvedQrSession,
};

/** Re-export computeAvailableStock for backward compatibility. */
export { computeAvailableStock } from "./real-service/utils";

/**
 * Real service implementation using backend APIs. Falls back to localStorage
 * for offline/demo mode when API is unavailable.
 */
export class RealRestaurantService {
  private useMockFallback = false;
  private mockService: MockRestaurantService | null = null;

  private tableService: TableService;
  private orderService: OrderService;
  private menuService: MenuService;
  private inventoryService: InventoryService;
  private promotionService: PromotionService;
  private userService: UserService;
  private shelfLifeService: ShelfLifeService;
  private branchService: BranchService;
  private calculationService: CalculationService;

  /** Initializes the service and checks API availability. */
  constructor() {
    this.tableService = new TableService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.orderService = new OrderService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.menuService = new MenuService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.inventoryService = new InventoryService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.promotionService = new PromotionService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.userService = new UserService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.shelfLifeService = new ShelfLifeService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.branchService = new BranchService(() => this.useMockFallback, () =>
      this.getMockService(),
    );
    this.calculationService = new CalculationService();

    this.checkApiHealth();
  }

  /** Checks if backend API is reachable. */
  private async checkApiHealth(): Promise<void> {
    try {
      await apiClient.get("/health", { errorPrefix: "Health check" });
      this.useMockFallback = false;
    } catch {
      this.useMockFallback = true;
      this.mockService = new MockRestaurantService();
    }
  }

  /** Gets the mock service instance, creating if needed. */
  private getMockService(): MockRestaurantService {
    if (!this.mockService) {
      this.mockService = new MockRestaurantService();
    }
    return this.mockService;
  }

  /** Reads current state - delegates to mock in fallback mode. */
  public getState(): RestaurantState {
    if (this.useMockFallback) {
      return this.getMockService().getState();
    }
    return this.getMockService().getState();
  }

  /** Persists state - delegates to mock in fallback mode. */
  public saveState(state: RestaurantState): void {
    if (this.useMockFallback) {
      this.getMockService().saveState(state);
    }
  }

  /** Restores all demo data - delegates to mock in fallback mode. */
  public resetDemoData(): RestaurantState {
    if (this.useMockFallback) {
      return this.getMockService().resetDemoData();
    }
    return this.getMockService().resetDemoData();
  }

  /** Sets the active restaurant branch id. */
  public setActiveBranch(branchId: string): RestaurantState {
    if (this.useMockFallback) {
      return this.getMockService().setActiveBranch(branchId);
    }
    localStorage.setItem("activeBranchId", branchId);
    // shortcut: real mode has no server state endpoint yet, returns local state.
    return this.getState();
  }

  // Table & Session Management
  public async resolveSessionByQrToken(
    token: string,
  ): Promise<ResolvedQrSession | null> {
    return this.tableService.resolveSessionByQrToken(token);
  }

  public async openTableSession(
    tableId: string,
  ): Promise<OperationResult<TableSession>> {
    return this.tableService.openTableSession(tableId);
  }

  public async closeTableSession(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.closeTableSession(tableId);
  }

  public async cancelTableReservation(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.cancelTableReservation(tableId);
  }

  public async addDiningTable(
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ): Promise<OperationResult<DiningTable>> {
    return this.tableService.addDiningTable(
      branchId,
      tableNumber,
      areaName,
      capacity,
    );
  }

  public async updateDiningTable(
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ): Promise<OperationResult<DiningTable>> {
    return this.tableService.updateDiningTable(tableId, payload);
  }

  public async deleteDiningTable(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.deleteDiningTable(tableId);
  }

  public async renameTableArea(
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.renameTableArea(
      branchId,
      oldAreaName,
      newAreaName,
    );
  }

  // Order & Payment Management
  public async placeOrder(
    params: PlaceOrderParams,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.placeOrder(params);
  }

  public async cancelOrder(orderId: string): Promise<OperationResult<null>> {
    return this.orderService.cancelOrder(orderId);
  }

  public async advanceKitchenOrder(
    orderId: string,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.advanceKitchenOrder(orderId);
  }

  public async toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.toggleOrderLineReady(orderId, lineIndex);
  }

  public async paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySingleOrder(orderId, method);
  }

  public async paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySessionOrders(sessionId, method, voucherCode);
  }

  public async settleAndCloseSession(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.settleAndCloseSession(
      sessionId,
      method,
      voucherCode,
    );
  }

  public async createServiceCall(
    branchId: string,
    tableNumber: string,
    requestType: string,
  ): Promise<OperationResult<null>> {
    return this.orderService.createServiceCall(
      branchId,
      tableNumber,
      requestType,
    );
  }

  public async resolveServiceCall(callId: string): Promise<void> {
    return this.orderService.resolveServiceCall(callId);
  }

  // Menu & Category Management
  public async toggleMenuItemAvailability(menuId: string): Promise<void> {
    return this.menuService.toggleMenuItemAvailability(menuId);
  }

  public async upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): Promise<OperationResult<MenuItem>> {
    return this.menuService.upsertMenuItem(payload);
  }

  public async updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ): Promise<OperationResult<null>> {
    return this.menuService.updateMenuBom(menuId, bom, recipeSteps, modifiers);
  }

  // Inventory Management
  public async receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): Promise<OperationResult<null>> {
    return this.inventoryService.receiveStockBatch(ingredientId, addedQuantity);
  }

  public async addIngredient(
    payload: AddIngredientPayload,
  ): Promise<OperationResult<Ingredient>> {
    return this.inventoryService.addIngredient(payload);
  }

  public async addWarehouse(
    branchId: string,
    name: string,
    storageType: string,
  ): Promise<OperationResult<Warehouse>> {
    return this.inventoryService.addWarehouse(branchId, name, storageType);
  }

  public async addSupplier(
    payload: AddSupplierPayload,
  ): Promise<OperationResult<Supplier>> {
    return this.inventoryService.addSupplier(payload);
  }

  public async createPurchaseOrder(
    payload: CreatePurchaseOrderPayload,
  ): Promise<OperationResult<PurchaseOrder>> {
    return this.inventoryService.createPurchaseOrder(payload);
  }

  public async receivePurchaseOrder(
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ): Promise<OperationResult<PurchaseOrder>> {
    return this.inventoryService.receivePurchaseOrder(
      poId,
      receivedMap,
      expiryDatesMap,
    );
  }

  public async cancelPurchaseOrder(
    poId: string,
  ): Promise<OperationResult<null>> {
    return this.inventoryService.cancelPurchaseOrder(poId);
  }

  public async finalizeEndOfDayStocktake(
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ): Promise<OperationResult<StocktakeRecord | null>> {
    return this.inventoryService.finalizeEndOfDayStocktake(
      countedMap,
      branchId,
      closedBy,
    );
  }

  // Promotion & Voucher Management
  public async createVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.createVoucher(payload);
  }

  public async upsertVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.upsertVoucher(payload);
  }

  public async deleteVoucher(code: string): Promise<OperationResult<null>> {
    return this.promotionService.deleteVoucher(code);
  }

  public async toggleVoucher(code: string): Promise<void> {
    return this.promotionService.toggleVoucher(code);
  }

  // User Management
  public async createUserAccount(
    payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    return this.userService.createUserAccount(payload);
  }

  public async updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
  ): Promise<OperationResult<null>> {
    return this.userService.updateUserRbac(userId, role, bitmask, status);
  }

  // Shelf Life & Waste Management
  public async updateIngredientShelfLifeRule(
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
  ): Promise<OperationResult<Ingredient>> {
    return this.shelfLifeService.updateIngredientShelfLifeRule(
      ingredientId,
      openedShelfLifeHours,
      primaryExpiryDate,
    );
  }

  public async updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    return this.shelfLifeService.updateLabelTemplateConfig(config);
  }

  public async upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }): Promise<OperationResult<PrepTemplate>> {
    return this.shelfLifeService.upsertPrepTemplate(payload);
  }

  public async openIngredientPackage(
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.openIngredientPackage(
      ingredientId,
      batchQtyLabel,
      deductStockQty,
      staffName,
    );
  }

  public async createPrepBatchLabel(
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.createPrepBatchLabel(
      templateId,
      batchQtyLabel,
      deductStockQty,
      staffName,
    );
  }

  public async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.reportLabelForDisposal(labelId, disposalNote);
  }

  public async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.approveLabelDisposal(labelId, managerName);
  }

  public async recordWasteDisposal(payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }): Promise<OperationResult<WasteDisposalRecord>> {
    return this.shelfLifeService.recordWasteDisposal(payload);
  }

  public async submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    return this.shelfLifeService.submitCustomerReview(payload);
  }

  public async cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.cancelShelfLifeLabelByAdmin(
      labelId,
      adminName,
    );
  }

  // Branch Management
  public async addBranch(
    name: string,
    address: string,
    phone: string,
  ): Promise<OperationResult<Branch>> {
    return this.branchService.addBranch(name, address, phone);
  }

  public async toggleBranchActive(
    branchId: string,
  ): Promise<OperationResult<Branch>> {
    return this.branchService.toggleBranchActive(branchId);
  }

  public async deleteBranch(branchId: string): Promise<OperationResult<null>> {
    return this.branchService.deleteBranch(branchId);
  }

  // Calculation Utilities
  public evaluateVoucher(
    vouchers: readonly Voucher[],
    code: string | null,
    subtotal: number,
    branchId?: string,
  ): VoucherEvalResult {
    return this.calculationService.evaluateVoucher(
      vouchers,
      code,
      subtotal,
      branchId,
    );
  }

  public computeBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
  ): Map<string, number> {
    return this.calculationService.computeBomMap(lines, menuItems);
  }

  public resolveBranchBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
    branchId: string,
    ingredients: readonly Ingredient[],
    warehouses: readonly Warehouse[],
  ): Map<string, number> {
    return this.calculationService.resolveBranchBomMap(
      lines,
      menuItems,
      branchId,
      ingredients,
      warehouses,
    );
  }

  /** Checks if currently using mock fallback mode. */
  public isUsingMockFallback(): boolean {
    return this.useMockFallback;
  }

  /** Forces a re-check of API health. */
  public async refreshApiHealth(): Promise<void> {
    await this.checkApiHealth();
  }
}
/** Singleton service instance shared across React components. */
export const restaurantService = new RealRestaurantService();

// Re-export MockRestaurantService for fallback access
export { MockRestaurantService } from "./MockRestaurantService";
