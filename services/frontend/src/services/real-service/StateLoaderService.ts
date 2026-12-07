/**
 * Live Backend State Loader. Hydrates and caches synchronized RestaurantState
 * across all 6 backend microservices while tolerating role-restricted 401/403
 * endpoints gracefully.
 */

import {
  PERMISSIONS,
  type BomItem,
  type MenuItem,
  type PortalConfig,
  type RestaurantState,
} from "@/src/types/restaurant";
import {
  adminApi,
  inventoryApi,
  inventoryOpsApi,
  orderApi,
  paymentApi,
  promotionApi,
  restaurantApi,
  type ApiResult,
} from "../api";
import {
  convertApiBranch,
  convertApiCampaignToVoucher,
  convertApiDailyAvailability,
  convertApiIngredient,
  convertApiMenuItem,
  convertApiOrder,
  convertApiPrepTemplate,
  convertApiPurchaseOrder,
  convertApiReview,
  convertApiServiceCall,
  convertApiShelfLifeLabel,
  convertApiStocktake,
  convertApiStockTransfer,
  convertApiSupplier,
  convertApiTable,
  convertApiTableSession,
  convertApiUserToAccount,
  convertApiWarehouse,
  convertApiWasteDisposal,
  toNum,
} from "./utils";

const ACTIVE_BRANCH_KEY = "activeBranchId";
const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";

/** Returns whether the browser session currently holds a guest QR token. */
function hasStoredQrToken(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    (window.sessionStorage.getItem(QR_TOKEN_STORAGE_KEY) ?? "").trim().length >
    0
  );
}

/** Extracts successful array payload or falls back to empty array. */
function unwrapArray<T>(
  settled: PromiseSettledResult<ApiResult<readonly T[]>>,
): readonly T[] {
  if (
    settled.status === "fulfilled" &&
    settled.value.ok &&
    Array.isArray(settled.value.data)
  ) {
    return settled.value.data;
  }
  return [];
}

function requestArray<T>(
  userBitmask: number,
  requiredPermission: number,
  request: () => Promise<ApiResult<readonly T[]>>,
): Promise<ApiResult<readonly T[]>> {
  return requestArrayIf((userBitmask & requiredPermission) !== 0, request);
}

function requestArrayIf<T>(
  condition: boolean,
  request: () => Promise<ApiResult<readonly T[]>>,
): Promise<ApiResult<readonly T[]>> {
  return condition ? request() : Promise.resolve({ ok: true, data: [] });
}

/** Creates an empty RestaurantState shell bound to an active branch id. */
export function createEmptyRestaurantState(
  activeBranchId: string = "",
): RestaurantState {
  return {
    branches: [],
    activeBranchId,
    tables: [],
    sessions: [],
    menuItems: [],
    warehouses: [],
    ingredients: [],
    prepTemplates: [],
    shelfLifeLabels: [],
    labelTemplateConfig: undefined,
    suppliers: [],
    purchaseOrders: [],
    stocktakeHistory: [],
    wasteRecords: [],
    orders: [],
    vouchers: [],
    users: [],
    serviceCalls: [],
    reviews: [],
    activities: [],
    orderSequence: 0,
  };
}

/** Stateful synchronizer bridging backend REST APIs to synchronous getState(). */
export class StateLoaderService {
  private cachedState: RestaurantState;

  /** Initializes cached state using stored activeBranchId if available. */
  constructor() {
    const savedBranch =
      typeof window !== "undefined"
        ? (window.localStorage.getItem(ACTIVE_BRANCH_KEY) ?? "")
        : "";
    this.cachedState = createEmptyRestaurantState(savedBranch);
  }

  /** Returns the latest cached RestaurantState snapshot. */
  public getCachedState(): RestaurantState {
    return this.cachedState;
  }

  /** Updates cached active branch id and persists preference. */
  public setActiveBranch(branchId: string): RestaurantState {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_BRANCH_KEY, branchId);
    }
    this.cachedState = { ...this.cachedState, activeBranchId: branchId };
    return this.cachedState;
  }

  /** Synchronously inserts or replaces a menu item in the cached state snapshot. */
  public upsertCachedMenuItem(item: MenuItem): void {
    const exists = this.cachedState.menuItems.some((m) => m.id === item.id);
    const menuItems = exists
      ? this.cachedState.menuItems.map((m) => (m.id === item.id ? item : m))
      : [...this.cachedState.menuItems, item];
    this.cachedState = { ...this.cachedState, menuItems };
  }

  /** Synchronously removes a deleted menu item from the cached state snapshot. */
  public removeCachedMenuItem(menuId: string): void {
    this.cachedState = {
      ...this.cachedState,
      menuItems: this.cachedState.menuItems.filter((m) => m.id !== menuId),
    };
  }

  /** Fetches live domain datasets in parallel from all 6 microservices. */
  public async syncFromBackend(
    preferredBranchId?: string,
    userBitmask: number = 0,
  ): Promise<RestaurantState> {
    const branchRes = await restaurantApi.listBranches();
    const branches = branchRes.ok
      ? branchRes.data.map(convertApiBranch)
      : this.cachedState.branches;

    const savedBranch =
      preferredBranchId ??
      (typeof window !== "undefined"
        ? (window.localStorage.getItem(ACTIVE_BRANCH_KEY) ?? "")
        : "");
    const activeBranchId =
      branches.find((b) => b.id === savedBranch)?.id ??
      branches[0]?.id ??
      savedBranch;

    if (activeBranchId && typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_BRANCH_KEY, activeBranchId);
    }

    const branchParam = activeBranchId
      ? { branch_id: activeBranchId }
      : undefined;
    const canReadTables =
      (userBitmask &
        (PERMISSIONS.ORDER_CREATE |
          PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.PAYMENT_MAN |
          PERMISSIONS.MENU_MANAGE |
          PERMISSIONS.REPORT_VIEW)) !==
        0 || hasStoredQrToken();

    const results = await Promise.allSettled([
      restaurantApi.listMenuItems(branchParam),
      requestArrayIf(canReadTables, () =>
        restaurantApi.listTables(branchParam),
      ),
      requestArrayIf(canReadTables, () =>
        restaurantApi.listTableSessions(
          activeBranchId
            ? { branch_id: activeBranchId, status: "OPEN" }
            : { status: "OPEN" },
        ),
      ),
      requestArray(userBitmask, PERMISSIONS.ORDER_CREATE, () =>
        restaurantApi.listServiceCalls(branchParam),
      ),
      requestArray(userBitmask, PERMISSIONS.REPORT_VIEW, () =>
        restaurantApi.listReviews(branchParam),
      ),
      requestArrayIf(
        (userBitmask &
          (PERMISSIONS.ORDER_CREATE |
            PERMISSIONS.ORDER_PROCESS |
            PERMISSIONS.PAYMENT_MAN |
            PERMISSIONS.REPORT_VIEW)) !==
          0 || hasStoredQrToken(),
        () => orderApi.listOrders(branchParam),
      ),
      requestArray(userBitmask, PERMISSIONS.INVENTORY_MAN, () =>
        inventoryApi.listWarehouses(branchParam),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.INVENTORY_MAN |
          PERMISSIONS.RECIPE_MANAGE |
          PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.SHELF_LIFE_CONFIG |
          PERMISSIONS.REPORT_VIEW |
          PERMISSIONS.SUPPLIER_MANAGE,
        () => inventoryApi.listIngredients(),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.INVENTORY_MAN |
          PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.SHELF_LIFE_CONFIG |
          PERMISSIONS.REPORT_VIEW,
        () => inventoryApi.listStock(branchParam),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.RECIPE_MANAGE |
          PERMISSIONS.INVENTORY_MAN |
          PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.REPORT_VIEW,
        () => inventoryApi.listRecipes(),
      ),
      requestArray(userBitmask, PERMISSIONS.INVENTORY_MAN, () =>
        inventoryApi.listStocktakes({ branch_id: activeBranchId }),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.SUPPLIER_MANAGE |
          PERMISSIONS.PO_MANAGE |
          PERMISSIONS.INVENTORY_MAN |
          PERMISSIONS.SHELF_LIFE_CONFIG |
          PERMISSIONS.ORDER_PROCESS,
        () => inventoryOpsApi.listSuppliers(),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.PO_MANAGE,
        () => inventoryOpsApi.listPurchaseOrders(branchParam),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.SHELF_LIFE_CONFIG |
          PERMISSIONS.INVENTORY_MAN,
        () => inventoryOpsApi.listPrepTemplates(),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.ORDER_PROCESS | PERMISSIONS.SHELF_LIFE_CONFIG,
        () => inventoryOpsApi.listShelfLifeLabels(branchParam),
      ),
      requestArray(userBitmask, PERMISSIONS.INVENTORY_MAN, () =>
        inventoryOpsApi.listWasteDisposals(branchParam),
      ),
      promotionApi.listCampaigns(branchParam),
      requestArray(userBitmask, PERMISSIONS.USER_WRITE, () =>
        adminApi.listUsers(),
      ),
      requestArray(userBitmask, PERMISSIONS.INVENTORY_PRICE_WRITE, () =>
        inventoryApi.listPrices(branchParam),
      ),
      restaurantApi.getPortalConfig(),
      restaurantApi.listCategories(),
      requestArray(
        userBitmask,
        PERMISSIONS.PAYMENT_MAN | PERMISSIONS.REPORT_VIEW,
        () => paymentApi.listTransactions(),
      ),
      requestArray(userBitmask, PERMISSIONS.INVENTORY_MAN, () =>
        inventoryApi.listStockTransfers(branchParam),
      ),
      requestArray(
        userBitmask,
        PERMISSIONS.INVENTORY_MAN |
          PERMISSIONS.ORDER_PROCESS |
          PERMISSIONS.ORDER_CREATE |
          PERMISSIONS.MENU_MANAGE |
          PERMISSIONS.RECIPE_MANAGE,
        () => inventoryApi.listAvailability(branchParam),
      ),
    ]);

    const rawMenu = unwrapArray(results[0]);
    const rawTables = unwrapArray(results[1]);
    const rawSessions = unwrapArray(results[2]);
    const rawCalls = unwrapArray(results[3]);
    const rawReviews = unwrapArray(results[4]);
    const rawOrders = unwrapArray(results[5]);
    const rawWarehouses = unwrapArray(results[6]);
    const rawIngredients = unwrapArray(results[7]);
    const rawStock = unwrapArray(results[8]);
    const rawRecipes = unwrapArray(results[9]);
    const rawStocktakes = unwrapArray(results[10]);
    const rawSuppliers = unwrapArray(results[11]);
    const rawPos = unwrapArray(results[12]);
    const rawPrepTemplates = unwrapArray(results[13]);
    const rawLabels = unwrapArray(results[14]);
    const rawWaste = unwrapArray(results[15]);
    const rawCampaigns = unwrapArray(results[16]);
    const rawUsers = unwrapArray(results[17]);
    const rawPrices = unwrapArray(results[18]);
    const portalResult = results[19];
    const rawCategories = unwrapArray(results[20]);
    const rawTransactions = unwrapArray(results[21]);
    const rawTransfers = unwrapArray(results[22]);
    const rawAvailability = unwrapArray(results[23]);
    let portalConfig: PortalConfig | undefined = this.cachedState.portalConfig;
    if (
      portalResult?.status === "fulfilled" &&
      portalResult.value.ok &&
      portalResult.value.data
    ) {
      const apiCfg = portalResult.value.data;
      portalConfig = {
        slides: apiCfg.slides.map((s) => ({
          title: s.title,
          subtitle: s.subtitle,
          badgeText: s.badge_text,
          imageUrl: s.image_url,
        })),
        announcementActive: apiCfg.announcement_active,
        announcementText: apiCfg.announcement_text,
      };
    }
    const warehouses = rawWarehouses.map(convertApiWarehouse);
    const stockByIngredient = new Map(
      rawStock.map((s) => [s.ingredient_id, s]),
    );
    const ingredients = rawIngredients.map((ing) =>
      convertApiIngredient(ing, stockByIngredient.get(ing.id)),
    );
    const ingredientMap = new Map(ingredients.map((i) => [i.id, i]));

    const bomByMenu = new Map<string, readonly BomItem[]>();
    for (const recipe of rawRecipes) {
      if (!recipe.is_active) {
        continue;
      }
      bomByMenu.set(
        recipe.menu_item_id,
        recipe.items.map((item) => ({
          ingredientId: item.ingredient_id,
          ingredientName:
            ingredientMap.get(item.ingredient_id)?.name ?? item.ingredient_id,
          baseQuantity: toNum(item.quantity_per_unit),
          unit: item.unit,
        })),
      );
    }

    const categoryNameById = new Map(rawCategories.map((c) => [c.id, c.name]));
    const menuItems = rawMenu.map((m) =>
      convertApiMenuItem(
        {
          ...m,
          category_name:
            m.category_name?.trim() ||
            categoryNameById.get(m.category_id ?? "") ||
            "",
        },
        bomByMenu.get(m.id) ?? [],
      ),
    );
    const sessionByTable = new Map(rawSessions.map((s) => [s.table_id, s]));
    const tables = rawTables.map((t) =>
      convertApiTable(t, sessionByTable.get(t.id)?.id ?? null),
    );
    const tableNumById = new Map(tables.map((t) => [t.id, t.tableNumber]));
    const roundCountBySession = new Map<string, number>();
    for (const ord of rawOrders) {
      if (ord.session_id) {
        roundCountBySession.set(
          ord.session_id,
          (roundCountBySession.get(ord.session_id) ?? 0) + 1,
        );
      }
    }
    const sessions = rawSessions.map((s) =>
      convertApiTableSession(s, roundCountBySession.get(s.id) ?? 0),
    );
    const txByOrderId = new Map<
      string,
      {
        readonly tipAmount: number;
        readonly method: string;
        readonly refCode: string;
      }
    >();
    for (const tx of rawTransactions) {
      if (tx.status.toUpperCase() === "SUCCEEDED" && tx.order_id) {
        const prev = txByOrderId.get(tx.order_id);
        txByOrderId.set(tx.order_id, {
          tipAmount: (prev?.tipAmount ?? 0) + toNum(tx.tip_amount),
          method: tx.method.toUpperCase(),
          refCode: tx.reference_code,
        });
      }
    }
    const orders = rawOrders.map((o) => {
      const base = convertApiOrder(
        o,
        o.table_id ? (tableNumById.get(o.table_id) ?? "") : "",
      );
      const tx = txByOrderId.get(o.id);
      if (!tx) {
        return base;
      }
      return {
        ...base,
        tipAmount: tx.tipAmount,
        paymentStatus:
          tx.method === "CASH"
            ? ("PAID_CASH" as const)
            : ("PAID_ONLINE" as const),
        receiptId: base.receiptId ?? `RCP-${tx.refCode}`,
      };
    });
    const suppliers = rawSuppliers.map(convertApiSupplier);
    const supplierNameMap = new Map(suppliers.map((s) => [s.id, s.name]));
    const warehouseBranchMap = new Map(
      warehouses.map((w) => [w.id, w.branchId]),
    );

    const userNameById = new Map(rawUsers.map((u) => [u.id, u.full_name]));
    const ingredientPriceLogs = rawPrices
      .flatMap((entry) =>
        entry.history.map((h) => ({
          id: h.id,
          branchId: activeBranchId,
          ingredientId: h.ingredient_id,
          ingredientName: entry.name,
          unit: entry.unit,
          oldUnitCost: toNum(h.old_unit_cost),
          newUnitCost: toNum(h.new_unit_cost),
          reason: "Điều chỉnh đơn giá",
          updatedBy: userNameById.get(h.updated_by) ?? h.updated_by,
          updatedAt: h.effective_at,
        })),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    this.cachedState = {
      branches,
      activeBranchId,
      tables,
      sessions,
      menuItems,
      warehouses,
      stockTransfers: rawTransfers.map(convertApiStockTransfer),
      dailyAvailability: rawAvailability.map(convertApiDailyAvailability),
      ingredients,
      prepTemplates: rawPrepTemplates.map((p) =>
        convertApiPrepTemplate(
          p,
          ingredientMap.get(p.source_ingredient_id ?? "")?.name ?? "",
        ),
      ),
      shelfLifeLabels: rawLabels.map(convertApiShelfLifeLabel),
      labelTemplateConfig: this.cachedState.labelTemplateConfig,
      suppliers,
      purchaseOrders: rawPos.map((po) =>
        convertApiPurchaseOrder(
          po,
          supplierNameMap.get(po.supplier_id) ?? "",
          new Map(ingredients.map((i) => [i.id, i.name])),
        ),
      ),
      stocktakeHistory: rawStocktakes
        .filter(
          (stocktake) =>
            stocktake.status === "CLOSED" || stocktake.total_items > 0,
        )
        .map((stocktake) =>
          convertApiStocktake(
            stocktake,
            warehouseBranchMap.get(stocktake.warehouse_id) ?? activeBranchId,
          ),
        ),
      wasteRecords: rawWaste.map((w) =>
        convertApiWasteDisposal(
          w,
          ingredientMap.get(w.ingredient_id),
          warehouseBranchMap.get(w.warehouse_id ?? "") ?? activeBranchId,
        ),
      ),
      orders,
      vouchers: rawCampaigns.map(convertApiCampaignToVoucher),
      users: rawUsers.map(convertApiUserToAccount),
      serviceCalls: rawCalls.map(convertApiServiceCall),
      reviews: rawReviews.map(convertApiReview),
      portalConfig,
      activities: this.cachedState.activities,
      orderSequence: orders.length,
      ingredientPriceLogs,
    };
    return this.cachedState;
  }

  /** Loads state using the public customer permission set. */
  public async syncPublicFromBackend(
    preferredBranchId?: string,
  ): Promise<RestaurantState> {
    return this.syncFromBackend(preferredBranchId, PERMISSIONS.USER_READ);
  }
}
