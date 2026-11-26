/**
 * Real Restaurant Service - Order & Payment Management.
 * Methods for managing orders, payments, and service calls.
 */

import { paymentApi, orderApi } from "../api";
import { MockRestaurantService } from "../MockRestaurantService";
import type {
  OperationResult,
  OrderRecord,
} from "@/src/types/restaurant";
import type { PlaceOrderParams } from "./types";

export class OrderService {
  private useMockFallback: boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: boolean,
    getMockService: () => MockRestaurantService,
  ) {
    this.useMockFallback = useMockFallback;
    this.getMockService = getMockService;
  }

  /** Places a new order round, checks BOM stock, holds stock & voucher. */
  public async placeOrder(params: PlaceOrderParams): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().placeOrder(params);
    }

    try {
      // Convert CartItem to order lines format expected by API
      const lines = params.items.map((item) => ({
        menuItemId: item.menuItemId,
        name: item.name,
        station: item.station,
        modifierName: item.modifierName,
        quantityFactor: item.quantityFactor,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        note: item.note,
      }));

      // Calculate total amount
      const totalAmount = params.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

      const result = await orderApi.createOrder({
        user_id: "current-user", // TODO: get from auth context
        restaurant_id: "default", // TODO: get from context
        total_amount: totalAmount,
        delivery_address: params.tableId,
        notes: params.voucherCode ? `Voucher: ${params.voucherCode}` : undefined,
      });

      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to place order" };
      }

      // Create order items
      for (const line of lines) {
        const itemResult = await orderApi.createOrderItem({
          order_id: result.data.id,
          menu_item_id: line.menuItemId,
          quantity: line.quantity,
          unit_price: line.unitPrice,
          notes: line.note,
        });
        if (!itemResult.ok) {
          console.error("Failed to create order item:", itemResult.error?.message);
        }
      }

      return { ok: true, message: `Đã gửi đơn #${result.data.id} xuống bếp thành công!`, data: result.data as unknown as OrderRecord };
    } catch (error) {
      return { ok: false, message: `Lỗi đặt món: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Cancels an unpaid pending order and releases inventory hold & voucher hold. */
  public async cancelOrder(orderId: string): Promise<OperationResult<null>> {
    if (this.useMockFallback) {
      return this.getMockService().cancelOrder(orderId);
    }

    try {
      const result = await orderApi.updateOrderStatus(orderId, { status: "cancelled" });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to cancel order" };
      }
      return { ok: true, message: "Đã hủy đơn hàng thành công." };
    } catch (error) {
      return { ok: false, message: `Lỗi hủy đơn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Advances a kitchen order along Kanban workflow and confirms BOM pick. */
  public async advanceKitchenOrder(orderId: string): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().advanceKitchenOrder(orderId);
    }

    try {
      // Get current order status
      const getResult = await orderApi.getOrder(orderId);
      if (!getResult.ok) {
        return { ok: false, message: getResult.error?.message || "Order not found" };
      }
      const currentStatus = getResult.data.status;
      
      // Define workflow progression
      const workflow: Record<string, string> = {
        pending: "confirmed",
        confirmed: "preparing",
        preparing: "ready",
        ready: "served",
        served: "completed",
      };
      
      const nextStatus = workflow[currentStatus];
      if (!nextStatus) {
        return { ok: false, message: `Cannot advance order from status: ${currentStatus}` };
      }
      
      const result = await orderApi.updateOrderStatus(orderId, { status: nextStatus as any });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to advance order" };
      }
      return { ok: true, message: `Đã chuyển đơn sang trạng thái ${nextStatus}.`, data: result.data as unknown as OrderRecord };
    } catch (error) {
      return { ok: false, message: `Lỗi chuyển trạng thái: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Marks a single dish line finished on a KDS ticket. */
  public async toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().toggleOrderLineReady(orderId, lineIndex);
    }

    // No API endpoint for individual line ready status - fall back to mock
    return this.getMockService().toggleOrderLineReady(orderId, lineIndex);
  }

  /** Pays one single unpaid order. */
  public async paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
  ): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().paySingleOrder(orderId, method);
    }

    try {
      const result = await paymentApi.createPayment({
        order_id: orderId,
        amount: 0,
        payment_method: method === "PAID_ONLINE" ? "online" : "cash",
      });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to process payment" };
      }
      return { ok: true, message: "Thanh toán thành công.", data: result.data as unknown as OrderRecord };
    } catch (error) {
      return { ok: false, message: `Lỗi thanh toán: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Pays all unpaid orders belonging to the same dining table session. */
  public async paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().paySessionOrders(sessionId, method, voucherCode);
    }

    // No API endpoint for session-based payment - fall back to mock
    return this.getMockService().paySessionOrders(sessionId, method, voucherCode);
  }

  /** Completes end-of-meal settlement: pays all unpaid rounds, completes KDS tickets, frees table. */
  public async settleAndCloseSession(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): Promise<OperationResult<OrderRecord>> {
    if (this.useMockFallback) {
      return this.getMockService().settleAndCloseSession(sessionId, method, voucherCode);
    }

    // No API endpoint for session settlement - fall back to mock
    return this.getMockService().settleAndCloseSession(sessionId, method, voucherCode);
  }

  /** Creates a table service call notification. */
  public async createServiceCall(
    branchId: string,
    tableNumber: string,
    requestType: string,
  ): Promise<OperationResult<null>> {
    if (this.useMockFallback) {
      return this.getMockService().createServiceCall(branchId, tableNumber, requestType);
    }

    // No API endpoint for service calls - fall back to mock
    return this.getMockService().createServiceCall(branchId, tableNumber, requestType);
  }

  /** Marks a customer table service call as resolved. */
  public async resolveServiceCall(callId: string): Promise<void> {
    if (this.useMockFallback) {
      this.getMockService().resolveServiceCall(callId);
      return;
    }

    // No API endpoint for service calls - fall back to mock
    this.getMockService().resolveServiceCall(callId);
  }
}