/**
 * Live Backend State Loader. Hydrates and caches synchronized RestaurantState
 * across all 6 backend microservices while tolerating role-restricted 401/403
 * endpoints gracefully.
 */

import {
  PERMISSIONS,
  type BomItem,
  type RestaurantState,
} from "@/src/types/restaurant";
import {
  adminApi,
  inventoryApi,
  inventoryOpsApi,
  orderApi,
  promotionApi,
  restaurantApi,
  type ApiResult,
} from "../api";
import {
  convertApiBranch,
  convertApiCampaignToVoucher,
  convertApiIngredient,
  convertApiMenuItem,
  convertApiOrder,
  convertApiPrepTemplate,
  convertApiPurchaseOrder,
  convertApiReview,
  convertApiServiceCall,
  convertApiShelfLifeLabel,
  convertApiStocktake,
  convertApiSupplier,
  convertApiTable,
  convertApiTableSession,
  convertApiUserToAccount,
  convertApiWarehouse,
  convertApiWasteDisposal,
  toNum,
} from "./utils";

const ACTIVE_BRANCH_KEY = "activeBranchId";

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

  /** Clears cached state and active branch preference. */
  public resetState(): RestaurantState {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(ACTIVE_BRANCH_KEY);
    }
    this.cachedState = createEmptyRestaurantState("");
    return this.cachedState;
  }

  /** Fetches only public datasets for anonymous visitors. */
  public async syncPublicFromBackend(
    preferredBranchId?: string,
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
    const [menuRes, campaignsRes] = await Promise.all([
      restaurantApi.listMenuItems(branchParam),
      promotionApi.listCampaigns(branchParam),
    ]);
    const menuItems = menuRes.ok
      ? menuRes.data.map((m) => convertApiMenuItem(m))
      : [];
    const vouchers = campaignsRes.ok
      ? campaignsRes.data.map(convertApiCampaignToVoucher)
      : [];
    this.cachedState = {
      ...createEmptyRestaurantState(activeBranchId),
      branches,
      menuItems,
      vouchers,
    };
    return this.cachedState;
  }

  /** Fetches live domain datasets in parallel from all 6 microservices. */
  public async syncFromBackend(
    preferredBranchId?: string,
    userBitmask?: number,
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
    const serviceCallsResultPromise =
      userBitmask === undefined ||
      (userBitmask & PERMISSIONS.ORDER_CREATE) !== 0
        ? Promise.allSettled([restaurantApi.listServiceCalls(branchParam)])
        : undefined;
    const results = await Promise.allSettled([
      restaurantApi.listMenuItems(branchParam),
      restaurantApi.listTables(branchParam),
      restaurantApi.listTableSessions(
        activeBranchId
          ? { branch_id: activeBranchId, status: "OPEN" }
          : { status: "OPEN" },
      ),
      restaurantApi.listReviews(branchParam),
      orderApi.listOrders(branchParam),
      inventoryApi.listWarehouses(branchParam),
      inventoryApi.listIngredients(),
      inventoryApi.listStock(branchParam),
      inventoryApi.listRecipes(),
      inventoryApi.listStocktakes(),
      inventoryOpsApi.listSuppliers(),
      inventoryOpsApi.listPurchaseOrders(branchParam),
      inventoryOpsApi.listPrepTemplates(),
      inventoryOpsApi.listShelfLifeLabels(branchParam),
      inventoryOpsApi.listWasteDisposals(branchParam),
      promotionApi.listCampaigns(branchParam),
      adminApi.listUsers(),
    ]);
    const serviceCallsResult = serviceCallsResultPromise
      ? (await serviceCallsResultPromise)[0]
      : undefined;

    const rawMenu = unwrapArray(results[0]);
    const rawTables = unwrapArray(results[1]);
    const rawSessions = unwrapArray(results[2]);
    const rawCalls = serviceCallsResult ? unwrapArray(serviceCallsResult) : [];
    const rawReviews = unwrapArray(results[3]);
    const rawOrders = unwrapArray(results[4]);
    const rawWarehouses = unwrapArray(results[5]);
    const rawIngredients = unwrapArray(results[6]);
    const rawStock = unwrapArray(results[7]);
    const rawRecipes = unwrapArray(results[8]);
    const rawStocktakes = unwrapArray(results[9]);
    const rawSuppliers = unwrapArray(results[10]);
    const rawPos = unwrapArray(results[11]);
    const rawPrepTemplates = unwrapArray(results[12]);
    const rawLabels = unwrapArray(results[13]);
    const rawWaste = unwrapArray(results[14]);
    const rawCampaigns = unwrapArray(results[15]);
    const rawUsers = unwrapArray(results[16]);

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

    const menuItems = rawMenu.map((m) =>
      convertApiMenuItem(m, bomByMenu.get(m.id) ?? []),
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
    const orders = rawOrders.map((o) =>
      convertApiOrder(
        o,
        o.table_id ? (tableNumById.get(o.table_id) ?? "") : "",
      ),
    );
    const suppliers = rawSuppliers.map(convertApiSupplier);
    const supplierNameMap = new Map(suppliers.map((s) => [s.id, s.name]));
    const warehouseBranchMap = new Map(
      warehouses.map((w) => [w.id, w.branchId]),
    );

    this.cachedState = {
      branches,
      activeBranchId,
      tables,
      sessions,
      menuItems,
      warehouses,
      ingredients,
      prepTemplates: rawPrepTemplates.map((p) =>
        convertApiPrepTemplate(
          p,
          ingredientMap.get(p.source_ingredient_id)?.name ?? "",
        ),
      ),
      shelfLifeLabels: rawLabels.map(convertApiShelfLifeLabel),
      labelTemplateConfig: this.cachedState.labelTemplateConfig,
      suppliers,
      purchaseOrders: rawPos.map((po) =>
        convertApiPurchaseOrder(po, supplierNameMap.get(po.supplier_id) ?? ""),
      ),
      stocktakeHistory: rawStocktakes.map((st) =>
        convertApiStocktake(
          st,
          warehouseBranchMap.get(st.warehouse_id) ?? activeBranchId,
        ),
      ),
      wasteRecords: rawWaste.map((w) =>
        convertApiWasteDisposal(w, ingredientMap.get(w.ingredient_id)),
      ),
      orders,
      vouchers: rawCampaigns.map(convertApiCampaignToVoucher),
      users: rawUsers.map(convertApiUserToAccount),
      serviceCalls: rawCalls.map(convertApiServiceCall),
      reviews: rawReviews.map(convertApiReview),
      activities: this.cachedState.activities,
      orderSequence: orders.length,
    };
    return this.cachedState;
  }
}
