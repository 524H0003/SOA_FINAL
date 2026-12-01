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
import {
  convertApiServiceCall,
  toOrderStatus,
} from "@/src/services/real-service/utils";
import { backendRoleToFrontend } from "@/src/utils/formatters";

describe("RealRestaurantService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates branches under the active restaurant and respects endpoint permissions", async () => {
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
    const createBranchSpy = vi
      .spyOn(restaurantApi, "createBranch")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "br-2",
          restaurant_id: "rest-1",
          name: "AUTO_TEST_branch",
          address: "456 Lê Lợi",
          phone: "0900000001",
          is_active: true,
        },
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
    const state = await service.syncState(undefined, 4007);

    expect(state.branches).toHaveLength(1);
    expect(state.activeBranchId).toBe("br-1");
    expect(service.getState().activeBranchId).toBe("br-1");
    expect(state.users).toEqual([]);
    expect(restaurantApi.listServiceCalls).not.toHaveBeenCalled();

    const createdBranch = await service.addBranch(
      "AUTO_TEST_branch",
      "456 Lê Lợi",
      "0900000001",
    );
    expect(createdBranch.ok).toBe(true);
    expect(createBranchSpy).toHaveBeenCalledWith({
      restaurant_id: "rest-1",
      name: "AUTO_TEST_branch",
      address: "456 Lê Lợi",
      phone: "0900000001",
    });

    await service.syncState(undefined, 73);
    expect(restaurantApi.listTables).toHaveBeenCalledTimes(2);
    expect(restaurantApi.listTableSessions).toHaveBeenCalledTimes(2);
    expect(orderApi.listOrders).toHaveBeenCalledTimes(2);
    expect(restaurantApi.listServiceCalls).toHaveBeenCalledTimes(1);
    expect(restaurantApi.listReviews).toHaveBeenCalledTimes(1);
    expect(inventoryApi.listWarehouses).toHaveBeenCalledTimes(1);
    expect(inventoryApi.listIngredients).toHaveBeenCalledTimes(1);
    expect(inventoryApi.listStock).toHaveBeenCalledTimes(1);
    expect(inventoryOpsApi.listSuppliers).toHaveBeenCalledTimes(1);
    expect(adminApi.listUsers).toHaveBeenCalledTimes(1);
  });

  it("authenticates via HttpOnly cookie login endpoint", async () => {
    vi.spyOn(authApi, "login").mockResolvedValue({
      ok: true,
      data: {
        id: "u-admin",
        email: "admin@hotpot.vn",
        full_name: "Quản trị HTTT",
        role_name: "IT_ADMIN",
        permissions_bitmask: 4007,
        is_active: true,
      },
    });

    const service = new RealRestaurantService();
    const res = await service.login("admin@hotpot.vn", "AdminPassword123!");

    expect(res.ok).toBe(true);
    expect(res.data?.id).toBe("u-admin");
    expect(res.data?.role).toBe("ADMIN");
    expect(res.data?.bitmask).toBe(4007);
  });

  it("normalizes admin user list user_id and posts receipts to /api/v1/receipts", async () => {
    vi.spyOn(restaurantApi, "listBranches").mockResolvedValue({
      ok: true,
      data: [],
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
      data: [{ id: "wh-1", branch_id: "br-1", name: "Kho chính" }],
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
      ok: true,
      data: [
        {
          user_id: "u-list-1",
          email: "staff@hotpot.vn",
          full_name: "Nhân viên Quầy",
          role_name: "WAITER_CASHIER",
          permissions_bitmask: 9,
          is_active: true,
        },
      ],
    });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "rcpt-1" }), { status: 201 }),
      );

    const service = new RealRestaurantService();
    const state = await service.syncState();
    expect(state.users[0]?.id).toBe("u-list-1");

    const receiptRes = await inventoryApi.createStockReceipt({
      warehouse_id: "wh-1",
      items: [{ ingredient_id: "ing-1", quantity: 5 }],
    });
    expect(receiptRes.ok).toBe(true);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain("/api/v1/receipts");
  });

  it("converts backend payloads with missing enum fields without throwing", () => {
    const call = convertApiServiceCall({
      id: "call-1",
      branch_id: "br-1",
      table_number: "B01",
      request_type: "REFILL",
      resolved: true,
      created_at: "2026-11-30T00:00:00Z",
    });

    expect(call.resolved).toBe(true);
    expect(toOrderStatus(undefined)).toBe("AWAITING_CONFIRMATION");
    expect(toOrderStatus("INVENTORY_RESERVED")).toBe("AWAITING_CONFIRMATION");
    expect(toOrderStatus("CONFIRMED")).toBe("PENDING_KITCHEN");
    expect(backendRoleToFrontend(undefined)).toBe("CUSTOMER");
  });

  it("unwraps ReviewSummaryResponse object returned by GET /api/v1/reviews", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          total_reviews: 1,
          average_rating: 5,
          reviews: [
            {
              id: "rev-obj-1",
              branch_id: "br-1",
              table_number: "B01",
              rating: 5,
              topic: "Mon an",
              comment: "Rat ngon",
              created_at: "2026-11-29T00:00:00Z",
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await restaurantApi.listReviews({ branch_id: "br-1" });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0]?.id).toBe("rev-obj-1");
    }
  });
});
