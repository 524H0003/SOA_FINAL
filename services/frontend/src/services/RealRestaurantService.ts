/**
 * Real Restaurant Service orchestrator delegating to domain service adapters
 * and live backend state synchronization across all 6 microservices.
 */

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
  PortalConfig,
  PrepTemplate,
  PurchaseOrder,
  RestaurantState,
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
import { backendRoleToFrontend } from "@/src/utils/formatters";
import { authApi } from "./api/auth";
import { restaurantApi } from "./api/restaurant";
import { BranchService } from "./real-service/BranchService";
import { CalculationService } from "./real-service/CalculationService";
import { InventoryService } from "./real-service/InventoryService";
import { MenuService } from "./real-service/MenuService";
import { OrderService } from "./real-service/OrderService";
import { PromotionService } from "./real-service/PromotionService";
import { ShelfLifeService } from "./real-service/ShelfLifeService";
import { StateLoaderService } from "./real-service/StateLoaderService";
import { TableService } from "./real-service/TableService";
import { UserService } from "./real-service/UserService";
import type {
  AddIngredientPayload,
  AddSupplierPayload,
  ApiDailyMatrixRow,
  ApiRevenueCostMatrix,
  ApiTipPool,
  CreatePurchaseOrderLineInput,
  CreatePurchaseOrderPayload,
  CreateUserPayload,
  CreateVoucherPayload,
  PlaceOrderParams,
  ResolvedQrSession,
  UpsertMenuItemPayload,
  VoucherEvalResult,
} from "./real-service/types";
import { convertApiUserToAccount } from "./real-service/utils";

/** Re-export types for backward compatibility. */
export type {
  AddIngredientPayload,
  AddSupplierPayload,
  ApiDailyMatrixRow,
  ApiRevenueCostMatrix,
  ApiTipPool,
  CreatePurchaseOrderLineInput,
  CreatePurchaseOrderPayload,
  CreateUserPayload,
  CreateVoucherPayload,
  PlaceOrderParams,
  ResolvedQrSession,
  UpsertMenuItemPayload,
  VoucherEvalResult,
};

/** Real service facade coordinating all backend microservice adapters. */
export class RealRestaurantService {
  private readonly stateLoader = new StateLoaderService();
  private readonly tableService = new TableService();
  private readonly orderService = new OrderService();
  private readonly menuService = new MenuService();
  private readonly inventoryService = new InventoryService();
  private readonly promotionService = new PromotionService();
  private readonly userService = new UserService();
  private readonly shelfLifeService = new ShelfLifeService();
  private readonly branchService = new BranchService();
  private readonly calculationService = new CalculationService();

  /** Returns the latest cached live backend RestaurantState snapshot. */
  public getState(): RestaurantState {
    return this.stateLoader.getCachedState();
  }

  /** Synchronizes state from all 6 backend microservices into cache. */
  public async syncState(
    branchId?: string,
    userBitmask?: number,
  ): Promise<RestaurantState> {
    return this.stateLoader.syncFromBackend(branchId, userBitmask);
  }

  /** Synchronizes only public datasets for anonymous visitors. */
  public async syncPublicState(branchId?: string): Promise<RestaurantState> {
    return this.stateLoader.syncPublicFromBackend(branchId);
  }

  /** Switches active branch id and updates cached snapshot. */
  public setActiveBranch(branchId: string): RestaurantState {
    return this.stateLoader.setActiveBranch(branchId);
  }

  /** Authenticates user via HttpOnly cookie POST /api/v1/auth/login. */
  public async login(
    email: string,
    password: string,
  ): Promise<OperationResult<UserAccount>> {
    const res = await authApi.login({ email: email.trim(), password });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    const account = convertApiUserToAccount(res.data);
    return {
      ok: true,
      message: `Đăng nhập thành công (${account.fullName}).`,
      data: account,
    };
  }

  /** Reads public session status via GET /api/v1/auth/session-status. */
  public async verifyCurrentSession(): Promise<UserAccount | null> {
    const statusRes = await authApi.sessionStatus();
    if (!statusRes.ok || !statusRes.data.authenticated) {
      return null;
    }
    const status = statusRes.data;
    return {
      id: status.user_id ?? "USR-SESSION",
      email: status.email ?? "",
      phone: status.phone ?? "",
      fullName: status.full_name ?? status.email?.split("@")[0] ?? "Nhân viên",
      role: backendRoleToFrontend(status.role_name),
      bitmask: status.permissions_bitmask,
      status: "ACTIVE",
      branchId: status.branch_id,
    };
  }

  /** Logs out current user and clears HttpOnly auth cookies server-side. */
  public async logout(): Promise<void> {
    await authApi.logout();
  }

  /** Resolves a QR token to an active dining table and session. */
  public resolveSessionByQrToken(
    token: string,
  ): Promise<ResolvedQrSession | null> {
    return this.tableService.resolveSessionByQrToken(token);
  }

  /** Opens a new table session for the given table. */
  public openTableSession(
    tableId: string,
  ): Promise<OperationResult<TableSession>> {
    return this.tableService.openTableSession(tableId);
  }

  /** Closes an active table session. */
  public closeTableSession(tableId: string): Promise<OperationResult<null>> {
    return this.tableService.closeTableSession(tableId);
  }

  /** Cancels a table reservation. */
  public cancelTableReservation(
    tableId: string,
  ): Promise<OperationResult<null>> {
    return this.tableService.cancelTableReservation(tableId);
  }

  /** Adds a new dining table to a branch. */
  public addDiningTable(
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
  public updateDiningTable(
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
  public deleteDiningTable(tableId: string): Promise<OperationResult<null>> {
    return this.tableService.deleteDiningTable(tableId);
  }

  /** Renames a table area within a branch. */
  public renameTableArea(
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

  /** Places a new order round with quote locking and optional VietQR attempt. */
  public placeOrder(
    params: PlaceOrderParams,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.placeOrder(params);
  }

  /** Cancels an unpaid order and releases holds. */
  public cancelOrder(orderId: string): Promise<OperationResult<null>> {
    return this.orderService.cancelOrder(orderId);
  }

  /** Advances a kitchen KDS order to SERVED or COMPLETED. */
  public advanceKitchenOrder(
    orderId: string,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.advanceKitchenOrder(orderId);
  }

  /** Toggles individual dish ready state on KDS. */
  public toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.toggleOrderLineReady(orderId, lineIndex);
  }

  /** Pays for a single order via SePay VietQR or cash with optional tip. */
  public paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    tipAmount: number = 0,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySingleOrder(orderId, method, tipAmount);
  }

  /** Pays consolidated unpaid orders in a session with optional tip (UC-044). */
  public paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.paySessionOrders(
      sessionId,
      method,
      voucherCode,
      tipAmount,
    );
  }

  /** Settles all session orders and requests table auto-close (UC-044). */
  public settleAndCloseSession(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
    tipAmount: number = 0,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.settleAndCloseSession(
      sessionId,
      method,
      voucherCode,
      tipAmount,
    );
  }

  /** Creates a customer table service call (UC-043). */
  public createServiceCall(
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

  /** Resolves a customer service call (UC-043). */
  public resolveServiceCall(callId: string): Promise<void> {
    return this.orderService.resolveServiceCall(callId);
  }

  /** Toggles menu item availability. */
  public toggleMenuItemAvailability(menuId: string): Promise<void> {
    return this.menuService.toggleMenuItemAvailability(menuId);
  }

  /**
   * Creates or updates a menu item and updates cached catalog state
   * immediately.
   */
  public async upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): Promise<OperationResult<MenuItem>> {
    const res = await this.menuService.upsertMenuItem(payload);
    if (res.ok && res.data) {
      this.stateLoader.upsertCachedMenuItem(res.data);
    }
    return res;
  }

  /** Soft-deletes a menu item and removes it from cached catalog state. */
  public async deleteMenuItem(menuId: string): Promise<OperationResult<null>> {
    const res = await this.menuService.deleteMenuItem(menuId);
    if (res.ok) {
      this.stateLoader.removeCachedMenuItem(menuId);
    }
    return res;
  }

  /** Updates menu BOM recipe version. */
  public updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ): Promise<OperationResult<null>> {
    return this.menuService.updateMenuBom(menuId, bom, recipeSteps, modifiers);
  }

  /** Receives a stock receipt batch for an ingredient. */
  public receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): Promise<OperationResult<null>> {
    return this.inventoryService.receiveStockBatch(ingredientId, addedQuantity);
  }

  /** Adds a new inventory ingredient. */
  public addIngredient(
    payload: AddIngredientPayload,
  ): Promise<OperationResult<Ingredient>> {
    return this.inventoryService.addIngredient(payload);
  }

  /** Updates ingredient unit cost with history (UC-037). */
  public updateIngredientPrice(
    ingredientId: string,
    unitCost: number,
  ): Promise<OperationResult<Ingredient>> {
    return this.inventoryService.updateIngredientPrice(ingredientId, unitCost);
  }

  /** Adds a new warehouse to a branch. */
  public addWarehouse(
    branchId: string,
    name: string,
    storageType: string,
  ): Promise<OperationResult<Warehouse>> {
    return this.inventoryService.addWarehouse(branchId, name, storageType);
  }

  /** Adds a new signed supplier (UC-042). */
  public addSupplier(
    payload: AddSupplierPayload,
  ): Promise<OperationResult<Supplier>> {
    return this.inventoryService.addSupplier(payload);
  }

  /** Creates a supplier purchase order (UC-042). */
  public createPurchaseOrder(
    payload: CreatePurchaseOrderPayload,
  ): Promise<OperationResult<PurchaseOrder>> {
    return this.inventoryService.createPurchaseOrder(payload);
  }

  /** Receives actual hand-counted PO quantities (UC-042). */
  public receivePurchaseOrder(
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

  /** Cancels a pending purchase order (UC-042). */
  public cancelPurchaseOrder(poId: string): Promise<OperationResult<null>> {
    return this.inventoryService.cancelPurchaseOrder(poId);
  }

  /** Finalizes end-of-day stocktake (UC-024). */
  public finalizeEndOfDayStocktake(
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

  /** Creates a promotional voucher campaign (UC-033). */
  public createVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.createVoucher(payload);
  }

  /** Updates or creates a voucher campaign (UC-033). */
  public upsertVoucher(
    payload: CreateVoucherPayload,
  ): Promise<OperationResult<Voucher>> {
    return this.promotionService.upsertVoucher(payload);
  }

  /** Deletes a promotional voucher campaign. */
  public deleteVoucher(code: string): Promise<OperationResult<null>> {
    return this.promotionService.deleteVoucher(code);
  }

  /** Toggles voucher campaign active status. */
  public toggleVoucher(code: string): Promise<void> {
    return this.promotionService.toggleVoucher(code);
  }

  /** Fetches the live UC-040 Revenue, BOM Cost Matrix, and Tip Pool report. */
  public getRevenueCostMatrix(
    branchId: string,
    from: string,
    to: string,
  ): Promise<OperationResult<ApiRevenueCostMatrix>> {
    return this.promotionService.getRevenueCostMatrix(branchId, from, to);
  }

  /** Fetches the separated Tip Pool ledger (BR-023). */
  public getTipPool(
    branchId?: string,
    from?: string,
    to?: string,
  ): Promise<OperationResult<ApiTipPool>> {
    return this.promotionService.getTipPool(branchId, from, to);
  }

  /** Creates a staff account with 16-bit RBAC bitmask. */
  public createUserAccount(
    payload: CreateUserPayload,
  ): Promise<OperationResult<UserAccount>> {
    return this.userService.createUserAccount(payload);
  }

  /**
   * Updates staff RBAC role, 16-bit bitmask, active status, and optional
   * password reset.
   */
  public updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
    newPassword?: string,
  ): Promise<OperationResult<null>> {
    return this.userService.updateUserRbac(
      userId,
      role,
      bitmask,
      status,
      newPassword,
    );
  }

  /** Updates ingredient shelf life rule (UC-038). */
  public updateIngredientShelfLifeRule(
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
    storageCondition?: string,
    extra?: {
      readonly isActive?: boolean;
      readonly specification?: string;
      readonly usageInstructions?: string;
      readonly imageUrl?: string;
    },
  ): Promise<OperationResult<Ingredient>> {
    return this.shelfLifeService.updateIngredientShelfLifeRule(
      ingredientId,
      openedShelfLifeHours,
      primaryExpiryDate,
      storageCondition,
      extra,
    );
  }

  /** Updates thermal label template configuration (UC-038). */
  public updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    return this.shelfLifeService.updateLabelTemplateConfig(config);
  }

  /** Creates or updates a prep batch template (UC-038). */
  public upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId?: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
    readonly storageCondition?: string;
    readonly code?: string;
    readonly isActive?: boolean;
  }): Promise<OperationResult<PrepTemplate>> {
    return this.shelfLifeService.upsertPrepTemplate(payload);
  }

  /** Opens an ingredient package and prints a label (UC-038). */
  public openIngredientPackage(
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

  /** Creates a prep batch label (UC-038). */
  public createPrepBatchLabel(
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

  /** Reports a shelf-life label for disposal (UC-038). */
  public reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.reportLabelForDisposal(labelId, disposalNote);
  }

  /** Approves disposal of a shelf-life label (UC-038/UC-039). */
  public approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.approveLabelDisposal(labelId, managerName);
  }

  /** Records physical stock waste/spoilage disposal (UC-039). */
  public recordWasteDisposal(payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }): Promise<OperationResult<WasteDisposalRecord>> {
    return this.shelfLifeService.recordWasteDisposal(payload);
  }

  /** Submits a customer dining review (UC-041). */
  public submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly customerName?: string;
    readonly customerPhone?: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    return this.shelfLifeService.submitCustomerReview(payload);
  }

  /** Cancels an erroneously printed label by Admin (UC-038). */
  public cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return this.shelfLifeService.cancelShelfLifeLabelByAdmin(
      labelId,
      adminName,
    );
  }

  /** Adds a new restaurant branch. */
  public addBranch(
    name: string,
    address: string,
    phone: string,
  ): Promise<OperationResult<Branch>> {
    const state = this.stateLoader.getCachedState();
    const activeBranch = state.branches.find(
      (branch) => branch.id === state.activeBranchId,
    );
    if (!activeBranch) {
      return Promise.resolve({
        ok: false,
        message: "Không tìm thấy nhà hàng của chi nhánh đang chọn.",
      });
    }
    return this.branchService.addBranch(
      name,
      address,
      phone,
      activeBranch.restaurantId,
    );
  }

  /** Toggles branch active status. */
  public toggleBranchActive(
    branchId: string,
  ): Promise<OperationResult<Branch>> {
    return this.branchService.toggleBranchActive(branchId);
  }

  /** Soft-deletes a branch. */
  public deleteBranch(branchId: string): Promise<OperationResult<null>> {
    return this.branchService.deleteBranch(branchId);
  }

  /** Evaluates voucher eligibility locally against cached campaigns. */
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

  /** Computes aggregate BOM map across order lines. */
  public computeBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
  ): Map<string, number> {
    return this.calculationService.computeBomMap(lines, menuItems);
  }

  /** Resolves branch-scoped BOM map across warehouses. */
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

  /** Soft-deletes a staff account via user-auth-service. */
  public deleteUserAccount(userId: string): Promise<OperationResult<null>> {
    return this.userService.deleteUserAccount(userId);
  }

  /** Delivers one ready dish (or all ready dishes) of a ticket to the table. */
  public deliverOrderLines(
    orderId: string,
    lineIndex?: number,
  ): Promise<OperationResult<OrderRecord>> {
    return this.orderService.deliverOrderLines(orderId, lineIndex);
  }

  /**
   * Saves customer home storefront banner & announcement config (MARKETING or
   * IT_ADMIN).
   */
  public async savePortalConfig(
    config: PortalConfig,
  ): Promise<OperationResult<PortalConfig>> {
    const res = await restaurantApi.savePortalConfig({
      slides: config.slides.map((s) => ({
        title: s.title,
        subtitle: s.subtitle,
        badge_text: s.badgeText,
        image_url: s.imageUrl,
      })),
      announcement_active: config.announcementActive,
      announcement_text: config.announcementText,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error.message ?? "Không thể lưu cấu hình Trang chủ.",
      };
    }
    if (!res.data) {
      return { ok: false, message: "Không thể lưu cấu hình Trang chủ." };
    }
    const saved: PortalConfig = {
      slides: res.data.slides.map((s) => ({
        title: s.title,
        subtitle: s.subtitle,
        badgeText: s.badge_text,
        imageUrl: s.image_url,
      })),
      announcementActive: res.data.announcement_active,
      announcementText: res.data.announcement_text,
    };
    return { ok: true, message: "Đã lưu cấu hình Trang chủ.", data: saved };
  }
}

/** Singleton service instance shared across React components. */
export const restaurantService = new RealRestaurantService();
