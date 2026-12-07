/** Typed React Context contracts exposed by RestaurantProvider. */

import type {
  AccountStatus,
  BomItem,
  Branch,
  CartItem,
  CustomerReview,
  DiningTable,
  Ingredient,
  ItemModifier,
  LabelTemplateConfig,
  MenuItem,
  OperationResult,
  OrderRecord,
  PrepTemplate,
  PurchaseOrder,
  RestaurantState,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  ThemeMode,
  UserAccount,
  UserRole,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import type {
  AddIngredientPayload,
  AddSupplierPayload,
  ApiRevenueCostMatrix,
  ApiTipPool,
  CreatePurchaseOrderPayload,
  CreateUserPayload,
  CreateVoucherPayload,
  PlaceOrderParams,
  UpsertMenuItemPayload,
} from "@/src/services/real-service/types";

/** Async domain mutation callbacks shared via RestaurantContext. */
export interface RestaurantOperations {
  /** Opens a new table session for the given table. */
  readonly openTableSession: (
    tableId: string,
  ) => Promise<OperationResult<TableSession>>;
  /** Closes an active table session. */
  readonly closeTableSession: (
    tableId: string,
  ) => Promise<OperationResult<null>>;
  /** Cancels a table reservation. */
  readonly cancelTableReservation: (
    tableId: string,
  ) => Promise<OperationResult<null>>;
  /** Adds a new dining table to a branch. */
  readonly addDiningTable: (
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ) => Promise<OperationResult<DiningTable>>;
  /** Updates an existing dining table. */
  readonly updateDiningTable: (
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ) => Promise<OperationResult<DiningTable>>;
  /** Deletes a dining table. */
  readonly deleteDiningTable: (
    tableId: string,
  ) => Promise<OperationResult<null>>;
  /** Renames a table area within a branch. */
  readonly renameTableArea: (
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ) => Promise<OperationResult<null>>;
  /** Places a new order round. */
  readonly placeOrder: (
    params: PlaceOrderParams,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Cancels an unpaid order. */
  readonly cancelOrder: (orderId: string) => Promise<OperationResult<null>>;
  /** Advances a kitchen KDS order. */
  readonly advanceKitchenOrder: (
    orderId: string,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Toggles individual dish ready state on KDS. */
  readonly toggleOrderLineReady: (
    orderId: string,
    lineIndex: number,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Pays for a single order with optional tip. */
  readonly paySingleOrder: (
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    tipAmount?: number,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Pays all unpaid orders in a session with optional tip (UC-044). */
  readonly paySessionOrders: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null,
    tipAmount?: number,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Settles all session orders and closes table session (UC-044). */
  readonly settleAndCloseSession: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null,
    tipAmount?: number,
  ) => Promise<OperationResult<OrderRecord>>;
  /** Creates a service call for a table. */
  readonly createServiceCall: (
    branchId: string,
    tableNumber: string,
    requestType: string,
  ) => Promise<OperationResult<null>>;
  /** Resolves a service call. */
  readonly resolveServiceCall: (callId: string) => Promise<void>;
  /** Toggles menu item availability. */
  readonly toggleMenuItemAvailability: (menuId: string) => Promise<void>;
  /** Creates or updates a menu item. */
  readonly upsertMenuItem: (
    payload: UpsertMenuItemPayload,
  ) => Promise<OperationResult<MenuItem>>;
  /** Updates dish BOM recipe, steps, and modifiers. */
  readonly updateMenuBom: (
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ) => Promise<OperationResult<null>>;
  /** Adds a new restaurant branch. */
  readonly addBranch: (
    name: string,
    address: string,
    phone: string,
  ) => Promise<OperationResult<Branch>>;
  /** Toggles branch active status. */
  readonly toggleBranchActive: (
    branchId: string,
  ) => Promise<OperationResult<Branch>>;
  /** Deletes a restaurant branch. */
  readonly deleteBranch: (branchId: string) => Promise<OperationResult<null>>;
  /** Receives a direct stock batch. */
  readonly receiveStockBatch: (
    ingredientId: string,
    addedQuantity: number,
  ) => Promise<OperationResult<null>>;
  /** Adds a new ingredient. */
  readonly addIngredient: (
    payload: AddIngredientPayload,
  ) => Promise<OperationResult<Ingredient>>;
  /** Updates ingredient unit cost with history (UC-037). */
  readonly updateIngredientPrice: (
    ingredientId: string,
    unitCost: number,
  ) => Promise<OperationResult<Ingredient>>;
  /** Adds a new warehouse to a branch. */
  readonly addWarehouse: (
    branchId: string,
    name: string,
    warehouseType?: "MAIN" | "KITCHEN",
    parentWarehouseId?: string | null,
    isDefault?: boolean,
  ) => Promise<OperationResult<Warehouse>>;
  /** Adds a signed supplier (UC-042). */
  readonly addSupplier: (
    payload: AddSupplierPayload,
  ) => Promise<OperationResult<Supplier>>;
  /** Creates a purchase order (UC-042). */
  readonly createPurchaseOrder: (
    payload: CreatePurchaseOrderPayload,
  ) => Promise<OperationResult<PurchaseOrder>>;
  /** Receives a purchase order (UC-042). */
  readonly receivePurchaseOrder: (
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ) => Promise<OperationResult<PurchaseOrder>>;
  /** Cancels a purchase order (UC-042). */
  readonly cancelPurchaseOrder: (
    poId: string,
  ) => Promise<OperationResult<null>>;
  /** Finalizes end-of-day stocktake (UC-024). */
  readonly finalizeEndOfDayStocktake: (
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ) => Promise<OperationResult<StocktakeRecord | null>>;
  /** Creates a voucher campaign. */
  readonly createVoucher: (
    payload: CreateVoucherPayload,
  ) => Promise<OperationResult<Voucher>>;
  /** Updates or creates a voucher campaign. */
  readonly upsertVoucher: (
    payload: CreateVoucherPayload,
  ) => Promise<OperationResult<Voucher>>;
  /** Deletes a voucher campaign. */
  readonly deleteVoucher: (code: string) => Promise<OperationResult<null>>;
  /** Toggles voucher campaign active status. */
  readonly toggleVoucher: (code: string) => Promise<void>;
  /** Loads the live UC-040 Revenue/BOM Cost Matrix report. */
  readonly getRevenueCostMatrix: (
    branchId: string,
    from: string,
    to: string,
  ) => Promise<OperationResult<ApiRevenueCostMatrix>>;
  /** Loads the separated Tip Pool ledger (BR-023). */
  readonly getTipPool: (
    branchId?: string,
    from?: string,
    to?: string,
  ) => Promise<OperationResult<ApiTipPool>>;
  /** Creates a staff account with 16-bit RBAC. */
  readonly createUserAccount: (
    payload: CreateUserPayload,
  ) => Promise<OperationResult<UserAccount>>;
  /** Updates user RBAC role, bitmask, and active lock status. */
  readonly updateUserRbac: (
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
  ) => Promise<OperationResult<null>>;
  /** Updates ingredient shelf-life rule. */
  readonly updateIngredientShelfLifeRule: (
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
    storageCondition?: string,
  ) => Promise<OperationResult<Ingredient>>;
  /** Updates thermal label template configuration. */
  readonly updateLabelTemplateConfig: (
    config: LabelTemplateConfig,
  ) => Promise<OperationResult<LabelTemplateConfig>>;
  /** Creates or updates a prep batch template. */
  readonly upsertPrepTemplate: (payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId?: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
    readonly storageCondition?: string;
  }) => Promise<OperationResult<PrepTemplate>>;
  /** Opens a raw ingredient package and prints a label. */
  readonly openIngredientPackage: (
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) => Promise<OperationResult<ShelfLifeLabel>>;
  /** Creates a prep batch shelf-life label. */
  readonly createPrepBatchLabel: (
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) => Promise<OperationResult<ShelfLifeLabel>>;
  /** Reports a label for manager disposal approval. */
  readonly reportLabelForDisposal: (
    labelId: string,
    disposalNote: string,
  ) => Promise<OperationResult<ShelfLifeLabel>>;
  /** Approves disposal of a reported label. */
  readonly approveLabelDisposal: (
    labelId: string,
    managerName: string,
  ) => Promise<OperationResult<ShelfLifeLabel>>;
  /** Cancels an erroneously printed label by Admin. */
  readonly cancelShelfLifeLabelByAdmin: (
    labelId: string,
    adminName: string,
  ) => Promise<OperationResult<ShelfLifeLabel>>;
  /** Records physical stock waste/spoilage disposal. */
  readonly recordWasteDisposal: (payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }) => Promise<OperationResult<WasteDisposalRecord>>;
  /** Submits a customer dining review. */
  readonly submitCustomerReview: (payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly customerName?: string;
    readonly customerPhone?: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }) => Promise<OperationResult<CustomerReview>>;
}

/** React context contract exposed across customer and backoffice spaces. */
export interface RestaurantContextValue extends RestaurantOperations {
  /** Synchronized global restaurant state. */
  readonly state: RestaurantState;
  /** Currently signed-in user account (or guest customer). */
  readonly currentUser: UserAccount;
  /** Whether user holds an active authenticated cookie session. */
  readonly isAuthenticated: boolean;
  /** Whether the initial public session-status check has completed. */
  readonly isSessionReady: boolean;
  /** Validated opaque QR session token bound to the seated table. */
  readonly activeQrToken: string;
  /** Active seated table id derived strictly from activeQrToken (or empty). */
  readonly selectedTableId: string;
  /** Draft cart lines before order round submission. */
  readonly cart: readonly CartItem[];
  /** Current light or dark theme preference. */
  readonly theme: ThemeMode;
  /** True while switching active branch & synchronizing branch datasets. */
  readonly isSwitchingBranch: boolean;
  /** Target branch name displayed during branch transition loading. */
  readonly switchingBranchName: string;
  /** Triggers live backend state synchronization. */
  readonly refreshState: () => void;
  /** Authenticates via real HttpOnly cookie POST /api/v1/auth/login. */
  readonly loginWithCredentials: (
    email: string,
    password: string,
  ) => Promise<OperationResult<UserAccount>>;
  /** Terminates active cookie session and reverts to customer identity. */
  readonly signOutUser: () => void;
  /** Binds this device to a verified table session QR token. */
  readonly setActiveQrToken: (token: string) => void;
  /** Releases bound table session token from this device. */
  readonly clearActiveQrToken: () => void;
  /** Adds a dish customization line into the cart. */
  readonly addToCart: (item: CartItem) => void;
  /** Changes quantity of a cart line, removing when quantity <= 0. */
  readonly updateCartQty: (lineKey: string, delta: number) => void;
  /** Removes a line item from cart. */
  readonly removeFromCart: (lineKey: string) => void;
  /** Empties the customer cart. */
  readonly clearCart: () => void;
  /** Switches active branch id and syncs branch data. */
  readonly selectBranch: (branchId: string) => void;
  /** Toggles between light and dark theme modes. */
  readonly toggleTheme: () => void;
}
