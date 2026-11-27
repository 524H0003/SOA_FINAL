import { beforeEach, describe, expect, it } from "vitest";
import { OrderService } from "@/src/services/real-service/OrderService";

describe("OrderService", () => {
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
  });

  it("returns failure for line ready (not implemented)", async () => {
    const result = await orderService.toggleOrderLineReady("order-123", 0);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for session payment (not implemented)", async () => {
    const result = await orderService.paySessionOrders(
      "session-1",
      "PAID_CASH",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for session settlement (not implemented)", async () => {
    const result = await orderService.settleAndCloseSession(
      "session-1",
      "PAID_CASH",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("returns failure for service calls (not implemented)", async () => {
    const result = await orderService.createServiceCall(
      "branch-1",
      "T1",
      "water",
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("throws for resolving a service call (not implemented)", async () => {
    await expect(orderService.resolveServiceCall("call-123")).rejects.toThrow(
      "chưa được triển khai",
    );
  });
});
