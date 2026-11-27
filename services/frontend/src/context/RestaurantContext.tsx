import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { toast } from "@/components/layout/PillToaster";

import { restaurantService } from "@/src/services/RealRestaurantService";
import type {
  CartItem,
  RestaurantState,
  ThemeMode,
  UserAccount,
  UserRole,
} from "@/src/types/restaurant";
import type {
  PlaceOrderParams,
  UpsertMenuItemPayload,
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  CreateVoucherPayload,
  CreateUserPayload,
} from "@/src/services/real-service/types";

const USER_STORAGE_KEY = "soa_hotpot_active_user_v1";
const SESSION_EXPIRES_KEY = "soa_hotpot_session_expires_v1";
const THEME_STORAGE_KEY = "soa_hotpot_theme_v1";
const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";
const LEGACY_TABLE_STORAGE_KEY = "soa_hotpot_table_v1";

/** Session Time-To-Live in milliseconds: 8 hours (standard operational shift). */
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

/** React context contract exposed across customer and backoffice spaces. */
export interface RestaurantContextValue {
  /** Synchronized global restaurant state. */
  readonly state: RestaurantState;
  /** Currently signed-in user account. */
  readonly currentUser: UserAccount;
  /** Whether user holds an active authenticated session within 8h TTL. */
  readonly isAuthenticated: boolean;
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
  /** Reloads synchronized state from service storage. */
  readonly refreshState: () => void;
  /** Switches active user by role for fast 6-actor demonstration. */
  readonly switchDemoRole: (role: UserRole) => void;
  /** Signs in by user identifier with 8-hour session TTL. */
  readonly signInUser: (userId: string) => void;
  /** Terminates active shift session and reverts to customer identity. */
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
  /** Switches active branch id. */
  readonly selectBranch: (branchId: string) => void;
  /** Toggles between light and dark theme modes. */
  readonly toggleTheme: () => void;

  // Async operations - Table Sessions
  /** Opens a new table session for the given table. */
  readonly openTableSession: (
    tableId: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").TableSession
    >
  >;
  /** Closes an active table session. */
  readonly closeTableSession: (
    tableId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Cancels a table reservation. */
  readonly cancelTableReservation: (
    tableId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Adds a new dining table to a branch. */
  readonly addDiningTable: (
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").DiningTable
    >
  >;
  /** Updates an existing dining table. */
  readonly updateDiningTable: (
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").DiningTable
    >
  >;
  /** Deletes a dining table. */
  readonly deleteDiningTable: (
    tableId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Renames a table area within a branch. */
  readonly renameTableArea: (
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;

  // Async operations - Orders
  /** Places a new order with the given parameters. */
  readonly placeOrder: (
    params: PlaceOrderParams,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;
  /** Cancels an existing order. */
  readonly cancelOrder: (
    orderId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Advances a kitchen order to the next stage. */
  readonly advanceKitchenOrder: (
    orderId: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;
  /** Toggles ready state of an order line. */
  readonly toggleOrderLineReady: (
    orderId: string,
    lineIndex: number,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;
  /** Pays for a single order. */
  readonly paySingleOrder: (
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;
  /** Pays for all orders in a session. */
  readonly paySessionOrders: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;
  /** Settles and closes a session. */
  readonly settleAndCloseSession: (
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").OrderRecord
    >
  >;

  // Async operations - Service Calls
  /** Creates a service call for a table. */
  readonly createServiceCall: (
    branchId: string,
    tableNumber: string,
    requestType: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Resolves a service call. */
  readonly resolveServiceCall: (callId: string) => Promise<void>;

  // Async operations - Menu
  /** Toggles menu item availability. */
  readonly toggleMenuItemAvailability: (menuId: string) => Promise<void>;
  /** Creates or updates a menu item. */
  readonly upsertMenuItem: (
    payload: UpsertMenuItemPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").MenuItem
    >
  >;
  /** Updates menu BOM, recipe steps, and modifiers. */
  readonly updateMenuBom: (
    menuId: string,
    bom: readonly import("@/src/types/restaurant").BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly import("@/src/types/restaurant").ItemModifier[],
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;

  // Async operations - Branches
  /** Adds a new branch. */
  readonly addBranch: (
    name: string,
    address: string,
    phone: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Branch
    >
  >;
  /** Toggles branch active status. */
  readonly toggleBranchActive: (
    branchId: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Branch
    >
  >;
  /** Deletes a branch. */
  readonly deleteBranch: (
    branchId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;

  // Async operations - Inventory
  /** Receives a stock batch for an ingredient. */
  readonly receiveStockBatch: (
    ingredientId: string,
    addedQuantity: number,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Adds a new ingredient. */
  readonly addIngredient: (
    payload: AddIngredientPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Ingredient
    >
  >;
  /** Adds a new warehouse to a branch. */
  readonly addWarehouse: (
    branchId: string,
    name: string,
    storageType: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Warehouse
    >
  >;
  /** Adds a new supplier. */
  readonly addSupplier: (
    payload: AddSupplierPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Supplier
    >
  >;
  /** Creates a purchase order. */
  readonly createPurchaseOrder: (
    payload: CreatePurchaseOrderPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").PurchaseOrder
    >
  >;
  /** Receives a purchase order. */
  readonly receivePurchaseOrder: (
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").PurchaseOrder
    >
  >;
  /** Cancels a purchase order. */
  readonly cancelPurchaseOrder: (
    poId: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Finalizes end-of-day stocktake. */
  readonly finalizeEndOfDayStocktake: (
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").StocktakeRecord | null
    >
  >;

  // Async operations - Promotions
  /** Creates a voucher. */
  readonly createVoucher: (
    payload: CreateVoucherPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Voucher
    >
  >;
  /** Updates or creates a voucher. */
  readonly upsertVoucher: (
    payload: CreateVoucherPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Voucher
    >
  >;
  /** Deletes a voucher. */
  readonly deleteVoucher: (
    code: string,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;
  /** Toggles voucher active status. */
  readonly toggleVoucher: (code: string) => Promise<void>;

  // Async operations - Users
  /** Creates a user account. */
  readonly createUserAccount: (
    payload: CreateUserPayload,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").UserAccount
    >
  >;
  /** Updates user RBAC settings. */
  readonly updateUserRbac: (
    userId: string,
    role: import("@/src/types/restaurant").UserRole,
    bitmask: number,
    status: import("@/src/types/restaurant").AccountStatus,
  ) => Promise<import("@/src/types/restaurant").OperationResult<null>>;

  // Async operations - Shelf Life
  /** Updates ingredient shelf life rule. */
  readonly updateIngredientShelfLifeRule: (
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").Ingredient
    >
  >;
  /** Updates label template configuration. */
  readonly updateLabelTemplateConfig: (
    config: import("@/src/types/restaurant").LabelTemplateConfig,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").LabelTemplateConfig
    >
  >;
  /** Creates or updates a prep template. */
  readonly upsertPrepTemplate: (payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").PrepTemplate
    >
  >;
  /** Opens an ingredient package and creates a label. */
  readonly openIngredientPackage: (
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").ShelfLifeLabel
    >
  >;
  /** Creates a prep batch label. */
  readonly createPrepBatchLabel: (
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").ShelfLifeLabel
    >
  >;
  /** Reports a label for disposal. */
  readonly reportLabelForDisposal: (
    labelId: string,
    disposalNote: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").ShelfLifeLabel
    >
  >;
  /** Approves a label disposal. */
  readonly approveLabelDisposal: (
    labelId: string,
    managerName: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").ShelfLifeLabel
    >
  >;
  /** Cancels a shelf life label by admin. */
  readonly cancelShelfLifeLabelByAdmin: (
    labelId: string,
    adminName: string,
  ) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").ShelfLifeLabel
    >
  >;

  // Async operations - Waste & Reviews
  /** Records a waste disposal. */
  readonly recordWasteDisposal: (payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").WasteDisposalRecord
    >
  >;
  /** Submits a customer review. */
  readonly submitCustomerReview: (payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }) => Promise<
    import("@/src/types/restaurant").OperationResult<
      import("@/src/types/restaurant").CustomerReview
    >
  >;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

/** Props accepted by RestaurantProvider wrapper component. */
export interface RestaurantProviderProps {
  /** Child React nodes wrapped by context provider. */
  readonly children: React.ReactNode;
}

/** Provides synchronized state, cart, RBAC user session, and theme toggle. */
export function RestaurantProvider({
  children,
}: RestaurantProviderProps): React.JSX.Element {
  const [state, setState] = useState<RestaurantState>(() =>
    restaurantService.getState(),
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = window.localStorage.getItem(USER_STORAGE_KEY);
    const expires = window.localStorage.getItem(SESSION_EXPIRES_KEY);
    return Boolean(saved && expires && Date.now() < Number(expires));
  });
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    const saved = window.localStorage.getItem(USER_STORAGE_KEY);
    const expires = window.localStorage.getItem(SESSION_EXPIRES_KEY);
    if (saved && expires && Date.now() < Number(expires)) {
      return saved;
    }
    return "USR-CUST";
  });
  const [activeQrToken, setActiveQrTokenState] = useState<string>(() => {
    window.localStorage.removeItem(LEGACY_TABLE_STORAGE_KEY);
    return window.localStorage.getItem(QR_TOKEN_STORAGE_KEY) ?? "";
  });
  const [cart, setCart] = useState<readonly CartItem[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });
  const [isSwitchingBranch, setIsSwitchingBranch] = useState<boolean>(false);
  const [switchingBranchName, setSwitchingBranchName] = useState<string>("");
  const switchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const resolvedQr = useMemo(() => {
    const clean = activeQrToken.trim();
    if (clean.length === 0) {
      return null;
    }
    const session = state.sessions.find((s) => s.qrToken === clean);
    if (!session) {
      return null;
    }
    const table = state.tables.find(
      (t) =>
        t.id === session.tableId &&
        t.status === "OCCUPIED" &&
        t.activeSessionId === session.id,
    );
    return table ? { table, session } : null;
  }, [activeQrToken, state.sessions, state.tables]);

  const selectedTableId = resolvedQr?.table.id ?? "";

  useEffect(() => {
    if (activeQrToken.trim().length > 0 && resolvedQr === null) {
      setActiveQrTokenState("");
      window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, [activeQrToken, resolvedQr]);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = () => {
      setState(restaurantService.getState());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const refreshState = useCallback(() => {
    setState(restaurantService.getState());
  }, []);

  const setActiveQrToken = useCallback((token: string) => {
    const clean = token.trim();
    setActiveQrTokenState(clean);
    if (clean.length > 0) {
      window.localStorage.setItem(QR_TOKEN_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, []);

  const clearActiveQrToken = useCallback(() => {
    setActiveQrTokenState("");
    window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    setCart([]);
  }, []);

  const signInUser = useCallback((userId: string) => {
    setActiveUserId(userId);
    setIsAuthenticated(true);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    window.localStorage.setItem(USER_STORAGE_KEY, userId);
    window.localStorage.setItem(SESSION_EXPIRES_KEY, String(expiresAt));
  }, []);

  const signOutUser = useCallback(() => {
    setActiveUserId("USR-CUST");
    setIsAuthenticated(false);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_EXPIRES_KEY);
    clearActiveQrToken();
  }, [clearActiveQrToken]);

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      if (role === "CUSTOMER") {
        signOutUser();
        return;
      }
      const latest = restaurantService.getState();
      const matched = latest.users.find(
        (u) => u.role === role && u.status === "ACTIVE",
      );
      if (matched) {
        signInUser(matched.id);
      }
    },
    [signInUser, signOutUser],
  );

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.lineKey === item.lineKey);
      if (idx === -1) {
        return [...prev, item];
      }
      return prev.map((c) =>
        c.lineKey === item.lineKey
          ? { ...c, quantity: c.quantity + item.quantity }
          : c,
      );
    });
  }, []);

  const updateCartQty = useCallback((lineKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.lineKey === lineKey ? { ...c, quantity: c.quantity + delta } : c,
        )
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((lineKey: string) => {
    setCart((prev) => prev.filter((c) => c.lineKey !== lineKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const selectBranch = useCallback(
    (branchId: string) => {
      if (state.activeBranchId === branchId) {
        return;
      }
      const targetBranch = state.branches.find((b) => b.id === branchId);
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
      setSwitchingBranchName(targetBranch?.name ?? "chi nhánh mới");
      setIsSwitchingBranch(true);
      switchTimerRef.current = window.setTimeout(() => {
        const nextState = restaurantService.setActiveBranch(branchId);
        setState(nextState);
        setIsSwitchingBranch(false);
        setSwitchingBranchName("");
        switchTimerRef.current = null;
        if (targetBranch) {
          toast.success(`Đã chuyển sang ${targetBranch.name}.`);
        }
      }, 450);
    },
    [state.activeBranchId, state.branches],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const currentUser = useMemo<UserAccount>(() => {
    const found = state.users.find((u) => u.id === activeUserId);
    return (
      found ??
      state.users[0] ?? {
        id: "USR-CUST",
        email: "",
        phone: "",
        fullName: "Khách hàng",
        role: "CUSTOMER",
        bitmask: 0,
        status: "ACTIVE",
      }
    );
  }, [state.users, activeUserId]);

  // Async operation wrappers that refresh state after completion
  const wrapAsync = useCallback(
    async <T,>(
      operation: () => Promise<
        import("@/src/types/restaurant").OperationResult<T>
      >,
      onSuccess?: (data: T) => void,
    ): Promise<import("@/src/types/restaurant").OperationResult<T>> => {
      const result = await operation();
      if (result.ok) {
        refreshState();
        if (onSuccess && result.data) {
          onSuccess(result.data);
        }
      }
      return result;
    },
    [refreshState],
  );

  const wrapAsyncVoid = useCallback(
    async (operation: () => Promise<void>): Promise<void> => {
      await operation();
      refreshState();
    },
    [refreshState],
  );

  // Table Sessions
  const openTableSession = useCallback(
    (tableId: string) =>
      wrapAsync(() => restaurantService.openTableSession(tableId)),
    [wrapAsync],
  );

  const closeTableSession = useCallback(
    (tableId: string) =>
      wrapAsync(() => restaurantService.closeTableSession(tableId)),
    [wrapAsync],
  );

  const cancelTableReservation = useCallback(
    (tableId: string) =>
      wrapAsync(() => restaurantService.cancelTableReservation(tableId)),
    [wrapAsync],
  );

  const addDiningTable = useCallback(
    (
      branchId: string,
      tableNumber: string,
      areaName: string,
      capacity: number,
    ) =>
      wrapAsync(() =>
        restaurantService.addDiningTable(
          branchId,
          tableNumber,
          areaName,
          capacity,
        ),
      ),
    [wrapAsync],
  );

  const updateDiningTable = useCallback(
    (
      tableId: string,
      payload: {
        readonly tableNumber: string;
        readonly areaName: string;
        readonly capacity: number;
      },
    ) => wrapAsync(() => restaurantService.updateDiningTable(tableId, payload)),
    [wrapAsync],
  );

  const deleteDiningTable = useCallback(
    (tableId: string) =>
      wrapAsync(() => restaurantService.deleteDiningTable(tableId)),
    [wrapAsync],
  );

  const renameTableArea = useCallback(
    (branchId: string, oldAreaName: string, newAreaName: string) =>
      wrapAsync(() =>
        restaurantService.renameTableArea(branchId, oldAreaName, newAreaName),
      ),
    [wrapAsync],
  );

  // Orders
  const placeOrder = useCallback(
    (params: PlaceOrderParams) =>
      wrapAsync(() => restaurantService.placeOrder(params)),
    [wrapAsync],
  );

  const cancelOrder = useCallback(
    (orderId: string) =>
      wrapAsync(() => restaurantService.cancelOrder(orderId)),
    [wrapAsync],
  );

  const advanceKitchenOrder = useCallback(
    (orderId: string) =>
      wrapAsync(() => restaurantService.advanceKitchenOrder(orderId)),
    [wrapAsync],
  );

  const toggleOrderLineReady = useCallback(
    (orderId: string, lineIndex: number) =>
      wrapAsync(() =>
        restaurantService.toggleOrderLineReady(orderId, lineIndex),
      ),
    [wrapAsync],
  );

  const paySingleOrder = useCallback(
    (orderId: string, method: "PAID_ONLINE" | "PAID_CASH") =>
      wrapAsync(() => restaurantService.paySingleOrder(orderId, method)),
    [wrapAsync],
  );

  const paySessionOrders = useCallback(
    (
      sessionId: string,
      method: "PAID_ONLINE" | "PAID_CASH",
      voucherCode: string | null,
    ) =>
      wrapAsync(() =>
        restaurantService.paySessionOrders(sessionId, method, voucherCode),
      ),
    [wrapAsync],
  );

  const settleAndCloseSession = useCallback(
    (
      sessionId: string,
      method: "PAID_ONLINE" | "PAID_CASH",
      voucherCode: string | null,
    ) =>
      wrapAsync(() =>
        restaurantService.settleAndCloseSession(sessionId, method, voucherCode),
      ),
    [wrapAsync],
  );

  // Service Calls
  const createServiceCall = useCallback(
    (branchId: string, tableNumber: string, requestType: string) =>
      wrapAsync(() =>
        restaurantService.createServiceCall(branchId, tableNumber, requestType),
      ),
    [wrapAsync],
  );

  const resolveServiceCall = useCallback(
    (callId: string) =>
      wrapAsyncVoid(() => restaurantService.resolveServiceCall(callId)),
    [wrapAsyncVoid],
  );

  // Menu
  const toggleMenuItemAvailability = useCallback(
    (menuId: string) =>
      wrapAsyncVoid(() => restaurantService.toggleMenuItemAvailability(menuId)),
    [wrapAsyncVoid],
  );

  const upsertMenuItem = useCallback(
    (payload: UpsertMenuItemPayload) =>
      wrapAsync(() => restaurantService.upsertMenuItem(payload)),
    [wrapAsync],
  );

  const updateMenuBom = useCallback(
    (
      menuId: string,
      bom: readonly import("@/src/types/restaurant").BomItem[],
      recipeSteps?: readonly string[],
      modifiers?: readonly import("@/src/types/restaurant").ItemModifier[],
    ) =>
      wrapAsync(() =>
        restaurantService.updateMenuBom(menuId, bom, recipeSteps, modifiers),
      ),
    [wrapAsync],
  );

  // Branches
  const addBranch = useCallback(
    (name: string, address: string, phone: string) =>
      wrapAsync(() => restaurantService.addBranch(name, address, phone)),
    [wrapAsync],
  );

  const toggleBranchActive = useCallback(
    (branchId: string) =>
      wrapAsync(() => restaurantService.toggleBranchActive(branchId)),
    [wrapAsync],
  );

  const deleteBranch = useCallback(
    (branchId: string) =>
      wrapAsync(() => restaurantService.deleteBranch(branchId)),
    [wrapAsync],
  );

  // Inventory
  const receiveStockBatch = useCallback(
    (ingredientId: string, addedQuantity: number) =>
      wrapAsync(() =>
        restaurantService.receiveStockBatch(ingredientId, addedQuantity),
      ),
    [wrapAsync],
  );

  const addIngredient = useCallback(
    (payload: AddIngredientPayload) =>
      wrapAsync(() => restaurantService.addIngredient(payload)),
    [wrapAsync],
  );

  const addWarehouse = useCallback(
    (branchId: string, name: string, storageType: string) =>
      wrapAsync(() =>
        restaurantService.addWarehouse(branchId, name, storageType),
      ),
    [wrapAsync],
  );

  const addSupplier = useCallback(
    (payload: AddSupplierPayload) =>
      wrapAsync(() => restaurantService.addSupplier(payload)),
    [wrapAsync],
  );

  const createPurchaseOrder = useCallback(
    (payload: CreatePurchaseOrderPayload) =>
      wrapAsync(() => restaurantService.createPurchaseOrder(payload)),
    [wrapAsync],
  );

  const receivePurchaseOrder = useCallback(
    (
      poId: string,
      receivedMap: ReadonlyMap<string, number>,
      expiryDatesMap?: ReadonlyMap<string, string>,
    ) =>
      wrapAsync(() =>
        restaurantService.receivePurchaseOrder(
          poId,
          receivedMap,
          expiryDatesMap,
        ),
      ),
    [wrapAsync],
  );

  const cancelPurchaseOrder = useCallback(
    (poId: string) =>
      wrapAsync(() => restaurantService.cancelPurchaseOrder(poId)),
    [wrapAsync],
  );

  const finalizeEndOfDayStocktake = useCallback(
    (countedMap: Map<string, number>, branchId?: string, closedBy?: string) =>
      wrapAsync(() =>
        restaurantService.finalizeEndOfDayStocktake(
          countedMap,
          branchId,
          closedBy,
        ),
      ),
    [wrapAsync],
  );

  // Promotions
  const createVoucher = useCallback(
    (payload: CreateVoucherPayload) =>
      wrapAsync(() => restaurantService.createVoucher(payload)),
    [wrapAsync],
  );

  const upsertVoucher = useCallback(
    (payload: CreateVoucherPayload) =>
      wrapAsync(() => restaurantService.upsertVoucher(payload)),
    [wrapAsync],
  );

  const deleteVoucher = useCallback(
    (code: string) => wrapAsync(() => restaurantService.deleteVoucher(code)),
    [wrapAsync],
  );

  const toggleVoucher = useCallback(
    (code: string) =>
      wrapAsyncVoid(() => restaurantService.toggleVoucher(code)),
    [wrapAsyncVoid],
  );

  // Users
  const createUserAccount = useCallback(
    (payload: CreateUserPayload) =>
      wrapAsync(() => restaurantService.createUserAccount(payload)),
    [wrapAsync],
  );

  const updateUserRbac = useCallback(
    (
      userId: string,
      role: import("@/src/types/restaurant").UserRole,
      bitmask: number,
      status: import("@/src/types/restaurant").AccountStatus,
    ) =>
      wrapAsync(() =>
        restaurantService.updateUserRbac(userId, role, bitmask, status),
      ),
    [wrapAsync],
  );

  // Shelf Life
  const updateIngredientShelfLifeRule = useCallback(
    (
      ingredientId: string,
      openedShelfLifeHours: number,
      primaryExpiryDate?: string,
    ) =>
      wrapAsync(() =>
        restaurantService.updateIngredientShelfLifeRule(
          ingredientId,
          openedShelfLifeHours,
          primaryExpiryDate,
        ),
      ),
    [wrapAsync],
  );

  const updateLabelTemplateConfig = useCallback(
    (config: import("@/src/types/restaurant").LabelTemplateConfig) =>
      wrapAsync(() => restaurantService.updateLabelTemplateConfig(config)),
    [wrapAsync],
  );

  const upsertPrepTemplate = useCallback(
    (payload: {
      readonly id?: string;
      readonly name: string;
      readonly sourceIngredientId: string;
      readonly unit: string;
      readonly prepShelfLifeHours: number;
    }) => wrapAsync(() => restaurantService.upsertPrepTemplate(payload)),
    [wrapAsync],
  );

  const openIngredientPackage = useCallback(
    (
      ingredientId: string,
      batchQtyLabel: string,
      deductStockQty: number,
      staffName: string,
    ) =>
      wrapAsync(() =>
        restaurantService.openIngredientPackage(
          ingredientId,
          batchQtyLabel,
          deductStockQty,
          staffName,
        ),
      ),
    [wrapAsync],
  );

  const createPrepBatchLabel = useCallback(
    (
      templateId: string,
      batchQtyLabel: string,
      deductStockQty: number,
      staffName: string,
    ) =>
      wrapAsync(() =>
        restaurantService.createPrepBatchLabel(
          templateId,
          batchQtyLabel,
          deductStockQty,
          staffName,
        ),
      ),
    [wrapAsync],
  );

  const reportLabelForDisposal = useCallback(
    (labelId: string, disposalNote: string) =>
      wrapAsync(() =>
        restaurantService.reportLabelForDisposal(labelId, disposalNote),
      ),
    [wrapAsync],
  );

  const approveLabelDisposal = useCallback(
    (labelId: string, managerName: string) =>
      wrapAsync(() =>
        restaurantService.approveLabelDisposal(labelId, managerName),
      ),
    [wrapAsync],
  );

  const cancelShelfLifeLabelByAdmin = useCallback(
    (labelId: string, adminName: string) =>
      wrapAsync(() =>
        restaurantService.cancelShelfLifeLabelByAdmin(labelId, adminName),
      ),
    [wrapAsync],
  );

  // Waste & Reviews
  const recordWasteDisposal = useCallback(
    (payload: {
      readonly branchId: string;
      readonly ingredientId: string;
      readonly quantity: number;
      readonly reasonCategory: string;
      readonly reasonDetail: string;
      readonly staffName: string;
    }) => wrapAsync(() => restaurantService.recordWasteDisposal(payload)),
    [wrapAsync],
  );

  const submitCustomerReview = useCallback(
    (payload: {
      readonly branchId: string;
      readonly tableNumber: string;
      readonly rating: number;
      readonly topic: string;
      readonly comment: string;
    }) => wrapAsync(() => restaurantService.submitCustomerReview(payload)),
    [wrapAsync],
  );

  const contextValue = useMemo<RestaurantContextValue>(
    () => ({
      state,
      currentUser,
      isAuthenticated,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
      switchDemoRole,
      signInUser,
      signOutUser,
      setActiveQrToken,
      clearActiveQrToken,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      selectBranch,
      toggleTheme,
      // Table Sessions
      openTableSession,
      closeTableSession,
      cancelTableReservation,
      addDiningTable,
      updateDiningTable,
      deleteDiningTable,
      renameTableArea,
      // Orders
      placeOrder,
      cancelOrder,
      advanceKitchenOrder,
      toggleOrderLineReady,
      paySingleOrder,
      paySessionOrders,
      settleAndCloseSession,
      // Service Calls
      createServiceCall,
      resolveServiceCall,
      // Menu
      toggleMenuItemAvailability,
      upsertMenuItem,
      updateMenuBom,
      // Branches
      addBranch,
      toggleBranchActive,
      deleteBranch,
      // Inventory
      receiveStockBatch,
      addIngredient,
      addWarehouse,
      addSupplier,
      createPurchaseOrder,
      receivePurchaseOrder,
      cancelPurchaseOrder,
      finalizeEndOfDayStocktake,
      // Promotions
      createVoucher,
      upsertVoucher,
      deleteVoucher,
      toggleVoucher,
      // Users
      createUserAccount,
      updateUserRbac,
      // Shelf Life
      updateIngredientShelfLifeRule,
      updateLabelTemplateConfig,
      upsertPrepTemplate,
      openIngredientPackage,
      createPrepBatchLabel,
      reportLabelForDisposal,
      approveLabelDisposal,
      cancelShelfLifeLabelByAdmin,
      // Waste & Reviews
      recordWasteDisposal,
      submitCustomerReview,
    }),
    [
      state,
      currentUser,
      isAuthenticated,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
      switchDemoRole,
      signInUser,
      signOutUser,
      setActiveQrToken,
      clearActiveQrToken,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      selectBranch,
      toggleTheme,
      openTableSession,
      closeTableSession,
      cancelTableReservation,
      addDiningTable,
      updateDiningTable,
      deleteDiningTable,
      renameTableArea,
      placeOrder,
      cancelOrder,
      advanceKitchenOrder,
      toggleOrderLineReady,
      paySingleOrder,
      paySessionOrders,
      settleAndCloseSession,
      createServiceCall,
      resolveServiceCall,
      toggleMenuItemAvailability,
      upsertMenuItem,
      updateMenuBom,
      addBranch,
      toggleBranchActive,
      deleteBranch,
      receiveStockBatch,
      addIngredient,
      addWarehouse,
      addSupplier,
      createPurchaseOrder,
      receivePurchaseOrder,
      cancelPurchaseOrder,
      finalizeEndOfDayStocktake,
      createVoucher,
      upsertVoucher,
      deleteVoucher,
      toggleVoucher,
      createUserAccount,
      updateUserRbac,
      updateIngredientShelfLifeRule,
      updateLabelTemplateConfig,
      upsertPrepTemplate,
      openIngredientPackage,
      createPrepBatchLabel,
      reportLabelForDisposal,
      approveLabelDisposal,
      cancelShelfLifeLabelByAdmin,
      recordWasteDisposal,
      submitCustomerReview,
    ],
  );

  return (
    <RestaurantContext.Provider value={contextValue}>
      {children}
    </RestaurantContext.Provider>
  );
}

/** Hook consuming RestaurantContext with runtime invariant guard. */
export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error("useRestaurant must be used inside RestaurantProvider.");
  }
  return ctx;
}
