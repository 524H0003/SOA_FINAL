/**
 * Loads the frontend restaurant state from backend APIs.
 *
 * Each domain is loaded independently so a failing or unavailable service does
 * not blank the entire application state.
 */

import { adminApi } from "../api/auth";
import { inventoryApi } from "../api/inventory";
import { orderApi } from "../api/order";
import { promotionApi } from "../api/promotion";
import { restaurantApi } from "../api/restaurant";
import { hasActiveSession, mapApiUserToUserAccount } from "../authSession";
import type {
  BomItem,
  Branch,
  DiningTable,
  Ingredient,
  MenuItem,
  OrderRecord,
  OrderStatus,
  RestaurantState,
  StocktakeRecord,
  TableSession,
  TableStatus,
  UserAccount,
  Voucher,
  Warehouse,
} from "@/src/types/restaurant";
import {
  convertApiIngredientToFrontend,
  convertApiStocktakeToFrontend,
  convertApiTableSessionToFrontend,
  convertApiTableToFrontend,
  convertApiVoucherToFrontend,
  convertApiWarehouseToFrontend,
} from "./utils";

/** Mutable working copy used while assembling the state snapshot. */
type MutableRestaurantState = {
  -readonly [K in keyof RestaurantState]: RestaurantState[K];
};

/** Returns an empty state with the locally selected branch preserved. */
export function createEmptyRestaurantState(): RestaurantState {
  return emptyState();
}

/** Builds the mutable working state used while loading backend data. */
function emptyState(): MutableRestaurantState {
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

/** Maps a backend table status to the frontend table status union. */
function mapTableStatus(status: string): TableStatus {
  switch (status) {
    case "occupied":
      return "OCCUPIED";
    case "reserved":
      return "RESERVED";
    case "maintenance":
      return "OUT_OF_SERVICE";
    default:
      return "AVAILABLE";
  }
}

/** Maps a backend order status to the frontend kitchen workflow status. */
function mapOrderStatus(status: string): OrderStatus {
  switch (status) {
    case "confirmed":
    case "preparing":
      return "PREPARING";
    case "ready":
    case "served":
      return "SERVED";
    case "completed":
      return "COMPLETED";
    case "cancelled":
      return "CANCELLED";
    default:
      return "PENDING_KITCHEN";
  }
}

/** Loads all supported domains from the backend into one state snapshot. */
export class StateService {
  /** Fetches a fresh state snapshot. */
  public async loadState(): Promise<RestaurantState> {
    const state = emptyState();
    const tasks: readonly Promise<void>[] = [
      this.loadBranches(state),
      this.loadTables(state),
      this.loadSessions(state),
      this.loadMenu(state),
      this.loadInventory(state),
      this.loadOrders(state),
      this.loadPromotions(state),
      this.loadUsers(state),
    ];
    await Promise.all(tasks.map((task) => task.catch(() => undefined)));

    if (!state.activeBranchId && state.branches.length > 0) {
      state.activeBranchId = state.branches[0]?.id ?? "";
    }
    return state;
  }

  /** Loads branches. */
  private async loadBranches(state: MutableRestaurantState): Promise<void> {
    const result = await restaurantApi.listBranches({ size: 1000 });
    if (!result.ok) {
      return;
    }
    const branches: Branch[] = result.data.items.map((branch) => ({
      id: branch.id,
      name: branch.name,
      address: branch.address,
      phone: branch.phone,
      isActive: branch.is_active,
    }));
    state.branches = branches;
  }

  /** Loads dining tables. */
  private async loadTables(state: MutableRestaurantState): Promise<void> {
    const result = await restaurantApi.listTables({ size: 1000 });
    if (!result.ok) {
      return;
    }
    const tables: DiningTable[] = result.data.items.map((table) => ({
      ...convertApiTableToFrontend(table),
      status: mapTableStatus(table.status),
    }));
    state.tables = tables;
  }

  /** Loads table sessions. */
  private async loadSessions(state: MutableRestaurantState): Promise<void> {
    const result = await restaurantApi.listTableSessions({ size: 1000 });
    if (!result.ok) {
      return;
    }
    const sessions: TableSession[] = result.data.items.map((session) =>
      convertApiTableSessionToFrontend(session),
    );
    state.sessions = sessions;
  }

  /** Loads menu categories, dishes, and recipe BOM lines. */
  private async loadMenu(state: MutableRestaurantState): Promise<void> {
    const [categoriesResult, menuResult, recipesResult] = await Promise.all([
      restaurantApi.listCategories({ size: 1000 }),
      restaurantApi.listMenuItems({ size: 1000 }),
      inventoryApi.listRecipes({ size: 1000 }),
    ]);
    if (!menuResult.ok) {
      return;
    }
    const categoryNames = new Map<string, string>();
    if (categoriesResult.ok) {
      categoriesResult.data.items.forEach((category) => {
        categoryNames.set(category.id, category.name);
      });
    }
    const ingredientNames = new Map<string, string>();
    const ingredientsResult = await inventoryApi.listIngredients({ size: 1000 });
    if (ingredientsResult.ok) {
      ingredientsResult.data.items.forEach((ingredient) => {
        ingredientNames.set(ingredient.id, ingredient.name);
      });
    }
    const bomByMenuItem = new Map<string, BomItem[]>();
    if (recipesResult.ok) {
      recipesResult.data.items.forEach((recipe) => {
        const line: BomItem = {
          ingredientId: recipe.ingredient_id,
          ingredientName:
            ingredientNames.get(recipe.ingredient_id) ?? recipe.ingredient_id,
          baseQuantity: recipe.quantity,
          unit: recipe.unit,
        };
        const lines = bomByMenuItem.get(recipe.menu_item_id) ?? [];
        lines.push(line);
        bomByMenuItem.set(recipe.menu_item_id, lines);
      });
    }
    const menuItems: MenuItem[] = menuResult.data.items.map((item) => ({
      id: item.id,
      category: categoryNames.get(item.category_id) ?? item.category_id,
      station: "HOT_POT",
      name: item.name,
      description: item.description,
      price: item.price,
      isAvailable: item.is_available,
      modifiers: [],
      bom: bomByMenuItem.get(item.id) ?? [],
      imageUrl: item.image_url,
    }));
    state.menuItems = menuItems;
  }

  /** Loads warehouses, ingredients, stock levels, and stocktakes. */
  private async loadInventory(state: MutableRestaurantState): Promise<void> {
    const [warehousesResult, ingredientsResult, inventoryResult, stocktakesResult] =
      await Promise.all([
        inventoryApi.listWarehouses({ size: 1000 }),
        inventoryApi.listIngredients({ size: 1000 }),
        inventoryApi.listInventory({ size: 1000 }),
        inventoryApi.listStocktakes({ size: 1000 }),
      ]);

    if (warehousesResult.ok) {
      const warehouses: Warehouse[] = warehousesResult.data.items.map(
        (warehouse) => convertApiWarehouseToFrontend(warehouse),
      );
      state.warehouses = warehouses;
    }

    if (ingredientsResult.ok) {
      const stockByIngredient = new Map<string, { physical: number; hold: number }>();
      if (inventoryResult.ok) {
        inventoryResult.data.items.forEach((record) => {
          const current = stockByIngredient.get(record.ingredient_id) ?? {
            physical: 0,
            hold: 0,
          };
          current.physical += record.quantity;
          current.hold += record.reserved_quantity ?? 0;
          stockByIngredient.set(record.ingredient_id, current);
        });
      }
      const ingredients: Ingredient[] = ingredientsResult.data.items.map(
        (ingredient) => {
          const converted = convertApiIngredientToFrontend(ingredient);
          const stock = stockByIngredient.get(ingredient.id);
          return {
            ...converted,
            physical: stock?.physical ?? converted.physical,
            hold: stock?.hold ?? converted.hold,
            standardUnitCost: ingredient.cost_per_unit,
          };
        },
      );
      state.ingredients = ingredients;
    }

    if (stocktakesResult.ok) {
      const stocktakeHistory: StocktakeRecord[] = stocktakesResult.data.items.map(
        (stocktake) => convertApiStocktakeToFrontend(stocktake),
      );
      state.stocktakeHistory = stocktakeHistory;
    }
  }

  /** Loads orders and their lines. */
  private async loadOrders(state: MutableRestaurantState): Promise<void> {
    const ordersResult = await orderApi.listOrders({ size: 1000 });
    if (!ordersResult.ok) {
      return;
    }
    const itemsResult = await orderApi.listOrderItems({ size: 1000 });
    const linesByOrder = new Map<string, NonNullable<OrderRecord["lines"][number]>[]>();
    if (itemsResult.ok) {
      itemsResult.data.items.forEach((item) => {
        const lines = linesByOrder.get(item.order_id) ?? [];
        lines.push({
          menuItemId: item.menu_item_id,
          name: item.menu_item_id,
          station: "HOT_POT",
          modifierName: "",
          quantityFactor: 1,
          unitPrice: item.unit_price,
          quantity: item.quantity,
          note: item.notes ?? "",
        });
        linesByOrder.set(item.order_id, lines);
      });
    }
    const orders: OrderRecord[] = ordersResult.data.items.map((order) => ({
      id: order.id,
      branchId: order.restaurant_id,
      tableId: "",
      tableNumber: "",
      sessionId: "",
      roundNumber: 1,
      lines: linesByOrder.get(order.id) ?? [],
      subtotal: order.total_amount,
      voucherCode: null,
      discountAmount: 0,
      finalTotal: order.total_amount,
      status: mapOrderStatus(order.status),
      paymentStatus: "UNPAID",
      ingredientsPicked: false,
      createdAt: order.created_at,
      receiptId: null,
    }));
    state.orders = orders;
    state.orderSequence = orders.length;
  }

  /** Loads campaigns and vouchers. */
  private async loadPromotions(state: MutableRestaurantState): Promise<void> {
    const [vouchersResult, campaignsResult] = await Promise.all([
      promotionApi.listVouchers({ size: 1000 }),
      promotionApi.listCampaigns({ size: 1000 }),
    ]);
    if (!vouchersResult.ok) {
      return;
    }
    const campaignNames = new Map<string, string>();
    if (campaignsResult.ok) {
      campaignsResult.data.items.forEach((campaign) => {
        campaignNames.set(campaign.id, campaign.name);
      });
    }
    const vouchers: Voucher[] = vouchersResult.data.items.map((voucher) => {
      const converted = convertApiVoucherToFrontend(voucher);
      return {
        ...converted,
        campaignName: campaignNames.get(voucher.campaign_id) ?? converted.campaignName,
        isActive: voucher.is_active,
      };
    });
    state.vouchers = vouchers;
  }

  /** Loads user accounts only when a staff session is active. */
  private async loadUsers(state: MutableRestaurantState): Promise<void> {
    if (!hasActiveSession()) {
      return;
    }
    const result = await adminApi.listUsers({ limit: 1000 });
    if (!result.ok) {
      return;
    }
    const users: UserAccount[] = await Promise.all(
      result.data.map(async (summary) => {
        const detail = await adminApi.getUser(summary.user_id);
        if (detail.ok) {
          return mapApiUserToUserAccount(detail.data);
        }
        return {
          id: summary.user_id,
          email: summary.email,
          phone: "",
          fullName: summary.name ?? summary.email,
          role: "CUSTOMER",
          bitmask: 0,
          status: summary.status === "active" ? "ACTIVE" : "LOCKED",
        };
      }),
    );
    state.users = users;
  }
}
