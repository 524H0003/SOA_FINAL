/**
 * Real Restaurant Service. Replaces MockRestaurantService with backend API
 * calls. Maintains the same interface for seamless migration.
 *
 * This file is now a thin orchestrator that delegates to specialized services.
 */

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
  CreatePurchaseOrderLineInput,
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
  CreatePurchaseOrderLineInput,
  CreateVoucherPayload,
  CreateUserPayload,
  VoucherEvalResult,
  ResolvedQrSession,
};

/** Re-export computeAvailableStock for backward compatibility. */
export { computeAvailableStock } from "./real-service/utils";

/** Real service implementation using backend APIs. */
export class RealRestaurantService {
  private tableService: TableService;
  private orderService: OrderService;
  private menuService: MenuService;
  private inventoryService: InventoryService;
  private promotionService: PromotionService;
  private userService: UserService;
  private shelfLifeService: ShelfLifeService;
  private branchService: BranchService;
  private calculationService: CalculationService;

  constructor() {
    this.tableService = new TableService();
    this.orderService = new OrderService();
    this.menuService = new MenuService();
    this.inventoryService = new InventoryService();
    this.promotionService = new PromotionService();
    this.userService = new UserService();
    this.shelfLifeService = new ShelfLifeService();
    this.branchService = new BranchService();
    this.calculationService = new CalculationService();
  }

  /** Reads current state from localStorage for activeBranchId. */
  public getState(): RestaurantState {
    // Real mode: state is managed server-side; return empty local state
    return {
      branches: [],
      tables: [],
      menuItems: [],
      ingredients: [],
      warehouses: [],
      suppliers: [],
      purchaseOrders: [],
      orders: [],
      sessions: [],
      vouchers: [],
      prepTemplates: [],
      shelfLifeLabels: [],
      labelTemplateConfig: undefined,
      stocktakeHistory: [],
      wasteRecords: [],
      users: [],
      serviceCalls: [],
      reviews: [],
      activities: [],
      orderSequence: 0,
      activeBranchId: localStorage.getItem("activeBranchId") || "",
    };
  }

  /** Persists state - no-op in real mode. */
  public saveState(): void {
    // No-op in real mode
  }

  /** Restores all demo data - clears localStorage in real mode. */
  public resetDemoData(): RestaurantState {
    localStorage.removeItem("activeBranchId");
    return {
      branches: [],
      tables: [],
      menuItems: [],
      ingredients: [],
      warehouses: [],
      suppliers: [],
      purchaseOrders: [],
      orders: [],
      sessions: [],
      vouchers: [],
      prepTemplates: [],
      shelfLifeLabels: [],
      labelTemplateConfig: undefined,
      stocktakeHistory: [],
      wasteRecords: [],
      users: [],
      serviceCalls: [],
      reviews: [],
      activities: [],
      orderSequence: 0,
      activeBranchId: "",
    };
  }

  /** Sets the active restaurant branch id. */
  public setActiveBranch(branchId: string): RestaurantState {
    localStorage.setItem("activeBranchId", branchId);
    return this.getState();
  }

  // Table & Session Management
  /** Resolves a QR token to a table session. */
  public async resolveSessionByQrToken(
    token: string,
  ): Promise<ResolvedQrSession | null> {
    return this.tableService.resolveSessionByQrToken(token);
  }

  /** Opens a new table session for the given table. */
  public async openTableSession(
    tableId: string,
  ): Promise<OperationResult<TableSession>> {
    return this.tableService.openTableSession(tableId);
  }

  /** Closes an active table session. */
  public async closeTableSession(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.closeTableSession(tableId);
  }

  /** Cancels a table reservation. */
  public async cancelTableReservation(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.cancelTableReservation(tableId);
  }

  /** Adds a new dining table to a branch. */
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

  /** Updates an existing dining table. */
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

  /** Deletes a dining table. */
  public async deleteDiningTable(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.deleteDiningTable(tableId);
  }

  /** Renames a table area within a branch. */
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
  /** Places a new order with the given parameters. */
  public async placeOrder(
    params: PlaceOrderParams,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.placeOrder(params);
  }

  /** Cancels an existing order. */
  public async cancelOrder(orderId: string): Promise<OperationResult<null>> {
    return this.orderService.cancelOrder(orderId);
  }

  /** Advances a kitchen order to the next stage. */
  public async advanceKitchenOrder(
    orderId: string,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.advanceKitchenOrder(orderId);
  }

  /** Toggles ready state of an order line. */
  public async toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.toggleOrderLineReady(orderId, lineIndex);
  }

  /** Pays for a single order. */
  public async paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySingleOrder(orderId, method);
  }

  /** Pays for all orders in a session. */
  public async paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySessionOrders(sessionId, method, voucherCode);
  }

  /** Settles and closes a session. */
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

  /** Creates a service call for a table. */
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

  /** Resolves a service call. */
  public async resolveServiceCall(callId: string): Promise<void> {
    return this.orderService.resolveServiceCall(callId);
  }

  // Menu & Category Management
  /** Toggles menu item availability. */
  public async toggleMenuItemAvailability(menuId: string): Promise<void> {
    return this.menuService.toggleMenuItemAvailability(menuId);
  }

  /** Creates or updates a menu item. */
  public async upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): Promise<OperationResult<MenuItem>> {
    return this.menuService.upsertMenuItem(payload);
  }

  /** Updates menu BOM, recipe steps, and modifiers. */
  public async updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ): Promise<OperationResult<null>> {
    return this.menuService.updateMenuBom(menuId, bom, recipeSteps, modifiers);
  }

  // Inventory Management
  /** Receives a stock batch for an ingredient. */
  public async receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): Promise<OperationResult<null>> {
    return this.inventoryService.receiveStockBatch(ingredientId, addedQuantity);
  }

  /** Adds a new ingredient. */
  public async addIngredient(
    payload: AddIngredientPayload,
  ): Promise<OperationResult<Ingredient>> {
    return this.inventoryService.addIngredient(payload);
  }

  /** Adds a new warehouse to a branch. */
  public async addWarehouse(
    branchId: string,
    name: string,
    storageType: string,
  ): Promise<OperationResult<Warehouse>> {
    return this.inventoryService.addWarehouse(branchId, name, storageType);
  }

  /** Adds a new supplier. */
  public async addSupplier(
    payload: AddSupplierPayload,
  ): Promise<OperationResult<Supplier>> {
    return this.inventoryService.addSupplier(payload);
  }

  /** Creates a purchase order. */
  public async createPurchaseOrder(
    payload: CreatePurchaseOrderPayload,
  ): Promise<OperationResult<PurchaseOrder>> {
    return this.inventoryService.createPurchaseOrder(payload);
  }

  /** Receives a purchase order. */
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

  /** Cancels a purchase order. */
  public async cancelPurchaseOrder(
    poId: string,
  ): Promise<OperationResult<null>> {
    return this.inventoryService.cancelPurchaseOrder(poId);
  }

  /** Finalizes end-of-day stocktake. */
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
  /** Creates a voucher. */
  public async createVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.createVoucher(payload);
  }

  /** Updates or creates a voucher. */
  public async upsertVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.upsertVoucher(payload);
  }

  /** Deletes a voucher. */
  public async deleteVoucher(code: string): Promise<OperationResult<null>> {
    return this.promotionService.deleteVoucher(code);
  }

  /** Toggles voucher active status. */
  public async toggleVoucher(code: string): Promise<void> {
    return this.promotionService.toggleVoucher(code);
  }

  // User Management
  /** Creates a user account. */
  public async createUserAccount(
    payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    return this.userService.createUserAccount(payload);
  }

  /** Updates user RBAC settings. */
  public async updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
  ): Promise<OperationResult<null>> {
    return this.userService.updateUserRbac(userId, role, bitmask, status);
  }

  // Shelf Life & Waste Management
  /** Updates ingredient shelf life rule. */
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

  /** Updates label template configuration. */
  public async updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    return this.shelfLifeService.updateLabelTemplateConfig(config);
  }

  /** Creates or updates a prep template. */
  public async upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }): Promise<OperationResult<PrepTemplate>> {
    return this.shelfLifeService.upsertPrepTemplate(payload);
  }

  /** Opens an ingredient package and creates a label. */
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

  /** Creates a prep batch label. */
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

  /** Reports a label for disposal. */
  public async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.reportLabelForDisposal(labelId, disposalNote);
  }

  /** Approves a label disposal. */
  public async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.approveLabelDisposal(labelId, managerName);
  }

  /** Records a waste disposal. */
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

  /** Submits a customer review. */
  public async submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    return this.shelfLifeService.submitCustomerReview(payload);
  }

  /** Cancels a shelf life label by admin. */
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
  /** Adds a new branch. */
  public async addBranch(
    name: string,
    address: string,
    phone: string,
  ): Promise<OperationResult<Branch>> {
    return this.branchService.addBranch(name, address, phone);
  }

  /** Toggles branch active status. */
  public async toggleBranchActive(
    branchId: string,
  ): Promise<OperationResult<Branch>> {
    return this.branchService.toggleBranchActive(branchId);
  }

  /** Deletes a branch. */
  public async deleteBranch(branchId: string): Promise<OperationResult<null>> {
    return this.branchService.deleteBranch(branchId);
  }

  // Calculation Utilities
  /** Evaluates a voucher against the given subtotal. */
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

  /** Computes BOM map from order lines and menu items. */
  public computeBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
  ): Map<string, number> {
    return this.calculationService.computeBomMap(lines, menuItems);
  }

  /** Resolves branch-specific BOM map with ingredients and warehouses. */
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
}

/** Singleton service instance shared across React components. */
export const restaurantService = new RealRestaurantService();
