import { afterEach, describe, expect, it, vi } from "vitest";
import {
  adminApi,
  authApi,
  inventoryApi,
  inventoryOpsApi,
  orderApi,
  promotionApi,
  restaurantApi,
} from "@/src/services/api";
import { RealRestaurantService } from "@/src/services/RealRestaurantService";

describe("RealRestaurantService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("instantiates and hydrates live state across services while tolerating 403", async () => {
    vi.spyOn(restaurantApi, "listBranches").mockResolvedValue({
      ok: true,
      data: [
        {
          id: "br-1",
          restaurant_id: "rest-1",
          name: "Chi nhánh Quận 1",
          address: "123 Lê Lợi",
          is_active: true,
        },
      ],
    });
    vi.spyOn(restaurantApi, "listMenuItems").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(restaurantApi, "listTables").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(restaurantApi, "listTableSessions").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(restaurantApi, "listServiceCalls").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(restaurantApi, "listReviews").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(orderApi, "listOrders").mockResolvedValue({ ok: true, data: [] });
    vi.spyOn(inventoryApi, "listWarehouses").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryApi, "listIngredients").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryApi, "listStock").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryApi, "listRecipes").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryApi, "listStocktakes").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryOpsApi, "listSuppliers").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryOpsApi, "listPurchaseOrders").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryOpsApi, "listPrepTemplates").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryOpsApi, "listShelfLifeLabels").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(inventoryOpsApi, "listWasteDisposals").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(promotionApi, "listCampaigns").mockResolvedValue({
      ok: true,
      data: [],
    });
    vi.spyOn(adminApi, "listUsers").mockResolvedValue({
      ok: false,
      error: { status: 403, message: "Forbidden" },
    });

    const service = new RealRestaurantService();
    const state = await service.syncState();

    expect(state.branches).toHaveLength(1);
    expect(state.activeBranchId).toBe("br-1");
    expect(service.getState().activeBranchId).toBe("br-1");
    expect(state.users).toEqual([]);
  });

  it("authenticates via HttpOnly cookie login endpoint", async () => {
    vi.spyOn(authApi, "login").mockResolvedValue({
      ok: true,
      data: {
        user: {
          id: "u-admin",
          email: "admin@hotpot.vn",
          full_name: "Quản trị HTTT",
          role_name: "IT_ADMIN",
          permissions_bitmask: 4007,
          is_active: true,
        },
      },
    });

    const service = new RealRestaurantService();
    const res = await service.login("admin@hotpot.vn", "AdminPassword123!");

    expect(res.ok).toBe(true);
    expect(res.data?.role).toBe("ADMIN");
    expect(res.data?.bitmask).toBe(4007);
  });
});
