import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { orderApi, paymentApi, restaurantApi } from "@/src/services/api";
import { OrderService } from "@/src/services/real-service/OrderService";

const SAMPLE_API_ORDER = {
  id: "ord-1",
  branch_id: "br-1",
  table_id: "tbl-1",
  session_id: "sess-1",
  round_number: 1,
  status: "CONFIRMED",
  subtotal_amount: 200000,
  discount_amount: 20000,
  tax_amount: 14400,
  total_amount: 194400,
  quote_version: 1,
  payment_succeeded: false,
  stock_consumed: false,
  items: [
    {
      id: "line-1",
      order_id: "ord-1",
      menu_item_id: "menu-1",
      menu_item_name: "Lẩu Thái",
      station: "HOT_POT",
      modifier_name: "Tiêu chuẩn",
      quantity_factor: 1,
      quantity: 1,
      unit_price: 200000,
      item_note: "",
      is_ready: false,
    },
  ],
  created_at: "2026-11-28T10:00:00Z",
};

describe("OrderService", () => {
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("omits default modifier labels when adding order items", async () => {
    const addSpy = vi.spyOn(orderApi, "addOrderItem").mockResolvedValue({
      ok: true,
      data: SAMPLE_API_ORDER,
    });
    vi.spyOn(orderApi, "finalizeQuote").mockResolvedValue({
      ok: true,
      data: SAMPLE_API_ORDER,
    });

    const result = await orderService.placeOrder({
      tableId: "tbl-1",
      branchId: "br-1",
      sessionId: "sess-1",
      voucherCode: null,
      payOnlineNow: false,
      items: [
        {
          lineKey: "menu-1::DEF::",
          menuItemId: "menu-1",
          name: "Lẩu Thái",
          station: "HOT_POT",
          modifierId: "DEF",
          modifierName: "Tiêu chuẩn",
          quantityFactor: 1,
          unitPrice: 200000,
          quantity: 1,
          note: "",
        },
      ],
    });

    expect(result.ok).toBe(true);
    expect(addSpy.mock.calls[0]?.[0].modifier_name).toBeUndefined();
  });

  it("toggles individual KDS dish line ready state via orderApi", async () => {
    vi.spyOn(orderApi, "getOrder").mockResolvedValue({
      ok: true,
      data: SAMPLE_API_ORDER,
    });
    const markSpy = vi.spyOn(orderApi, "markLineReady").mockResolvedValue({
      ok: true,
      data: {
        ...SAMPLE_API_ORDER,
        items: [{ ...SAMPLE_API_ORDER.items[0], is_ready: true }],
      },
    });

    const result = await orderService.toggleOrderLineReady("ord-1", 0);

    expect(result.ok).toBe(true);
    expect(markSpy).toHaveBeenCalledWith("ord-1", 0, true);
  });

  it("pays table session via UC-044 session settlement with tip_amount", async () => {
    const settleSpy = vi
      .spyOn(paymentApi, "createSessionSettlement")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "stl-1",
          session_id: "sess-1",
          branch_id: "br-1",
          order_ids: ["ord-1"],
          food_total: 194400,
          tip_amount: 20000,
          payable_total: 214400,
          close_session: false,
          status: "PENDING",
          attempt: {
            id: "att-1",
            order_id: "ord-1",
            branch_id: "br-1",
            session_id: "sess-1",
            amount: 214400,
            tip_amount: 20000,
            method: "ONLINE_SEPAY",
            provider: "sepay",
            reference_code: "LALC1234",
            status: "PENDING",
            qr_url: "https://qr.sepay.vn/img?acc=123&amount=214400",
            created_at: "2026-11-28T10:05:00Z",
          },
        },
      });
    vi.spyOn(orderApi, "getOrder").mockResolvedValue({
      ok: true,
      data: SAMPLE_API_ORDER,
    });

    const result = await orderService.paySessionOrders(
      "sess-1",
      "PAID_ONLINE",
      null,
      20000,
    );

    expect(result.ok).toBe(true);
    expect(result.data?.tipAmount).toBe(20000);
    expect(result.data?.qrUrl).toContain("qr.sepay.vn");
    expect(result.data?.paymentStatus).toBe("UNPAID");
    expect(result.data?.receiptId).toBeNull();
    expect(settleSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        session_id: "sess-1",
        method: "ONLINE_SEPAY",
        tip_amount: 20000,
        close_session: false,
      }),
      expect.any(String),
    );
  });

  it("settles cash session and confirms counter cash payment (UC-044)", async () => {
    vi.spyOn(paymentApi, "createSessionSettlement").mockResolvedValue({
      ok: true,
      data: {
        id: "stl-2",
        session_id: "sess-1",
        branch_id: "br-1",
        order_ids: ["ord-1"],
        food_total: 194400,
        tip_amount: 0,
        payable_total: 194400,
        close_session: true,
        status: "PENDING_CASH",
        attempt: {
          id: "att-2",
          order_id: "ord-1",
          branch_id: "br-1",
          session_id: "sess-1",
          amount: 194400,
          tip_amount: 0,
          method: "CASH",
          provider: "cash",
          reference_code: "CASH123",
          status: "PENDING_CASH",
          created_at: "2026-11-28T10:06:00Z",
        },
      },
    });
    const cashSpy = vi
      .spyOn(paymentApi, "confirmCashPayment")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "res-1",
          attempt_id: "att-2",
          status: "SUCCEEDED",
          receipt_no: "RCP-001",
          session_closed: true,
        },
      });
    vi.spyOn(orderApi, "getOrder").mockResolvedValue({
      ok: true,
      data: { ...SAMPLE_API_ORDER, payment_succeeded: true },
    });

    const result = await orderService.settleAndCloseSession(
      "sess-1",
      "PAID_CASH",
    );

    expect(result.ok).toBe(true);
    expect(result.data?.receiptId).toBe("RCP-001");
    expect(cashSpy).toHaveBeenCalledWith({
      attempt_id: "att-2",
      cash_received: 194400,
    });
  });

  it("creates and resolves customer table service calls (UC-043)", async () => {
      // Simulate a customer who has scanned a QR code at their table
      window.sessionStorage.setItem("activeQrToken", "qr-token-123");

    vi.spyOn(restaurantApi, "createServiceCall").mockResolvedValue({
      ok: true,
      data: {
        id: "call-1",
        branch_id: "br-1",
        table_number: "B01",
        request_type: "Châm nước lẩu",
        status: "OPEN",
        created_at: "2026-11-28T10:10:00Z",
      },
    });
    const resolveSpy = vi
      .spyOn(restaurantApi, "resolveServiceCall")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "call-1",
          branch_id: "br-1",
          table_number: "B01",
          request_type: "Châm nước lẩu",
          status: "RESOLVED",
          created_at: "2026-11-28T10:10:00Z",
        },
      });

    const created = await orderService.createServiceCall(
      "br-1",
      "B01",
      "Châm nước lẩu",
    );
    expect(created.ok).toBe(true);

    await orderService.resolveServiceCall("call-1");
    expect(resolveSpy).toHaveBeenCalledWith("call-1");
  });
});
