import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { OrderService } from "@/src/services/real-service/OrderService";

/** Minimal failure payload used as the mocked return value. */
const mockSuccess = { ok: true, message: "mock called" };

describe("OrderService", () => {
  let orderService: OrderService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    orderService = new OrderService(() => false, () => mockService);
  });

  it("returns failure instead of calling mock for line ready", async () => {
    const spy = vi
      .spyOn(mockService, "toggleOrderLineReady")
      .mockResolvedValue(mockSuccess);

    const result = await orderService.toggleOrderLineReady("order-123", 0);

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for session payment", async () => {
    const spy = vi
      .spyOn(mockService, "paySessionOrders")
      .mockResolvedValue(mockSuccess);

    const result = await orderService.paySessionOrders("session-1", "PAID_CASH");

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for session settlement", async () => {
    const spy = vi
      .spyOn(mockService, "settleAndCloseSession")
      .mockResolvedValue(mockSuccess);

    const result = await orderService.settleAndCloseSession(
      "session-1",
      "PAID_CASH",
    );

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure instead of calling mock for service calls", async () => {
    const spy = vi
      .spyOn(mockService, "createServiceCall")
      .mockResolvedValue(mockSuccess);

    const result = await orderService.createServiceCall("branch-1", "T1", "water");

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("does not call mock when resolving a service call", async () => {
    const spy = vi
      .spyOn(mockService, "resolveServiceCall")
      .mockImplementation(() => undefined);

    await expect(orderService.resolveServiceCall("call-123")).rejects.toThrow(
      "chưa được triển khai",
    );
    expect(spy).not.toHaveBeenCalled();
  });
});
