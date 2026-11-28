/** Order API module. Provides typed methods for order and order item operations. */

import { apiClient, type ApiResult } from "./client";

/** Order types */
export interface Order {
  readonly id: string;
  readonly user_id: string;
  readonly restaurant_id: string;
  readonly status:
    | "pending"
    | "confirmed"
    | "preparing"
    | "ready"
    | "served"
    | "completed"
    | "cancelled";
  readonly total_amount: number;
  readonly delivery_address: string | null;
  readonly notes: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateOrderRequest interface. */
export interface CreateOrderRequest {
  readonly user_id: string;
  readonly restaurant_id: string;
  readonly total_amount: number;
  readonly delivery_address?: string;
  readonly notes?: string;
}

/** Describes the UpdateOrderStatusRequest interface. */
export interface UpdateOrderStatusRequest {
  readonly status:
    | "pending"
    | "confirmed"
    | "preparing"
    | "ready"
    | "served"
    | "completed"
    | "cancelled";
}

/** Order Item types */
export interface OrderItem {
  readonly id: string;
  readonly order_id: string;
  readonly menu_item_id: string;
  readonly quantity: number;
  readonly unit_price: number;
  readonly total_price: number;
  readonly notes: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreateOrderItemRequest interface. */
export interface CreateOrderItemRequest {
  readonly order_id: string;
  readonly menu_item_id: string;
  readonly quantity: number;
  readonly unit_price: number;
  readonly notes?: string;
}

/** Describes the UpdateOrderItemRequest interface. */
export interface UpdateOrderItemRequest {
  readonly quantity?: number;
  readonly unit_price?: number;
  readonly notes?: string;
}

/** Order API */
export const orderApi = {
  // Orders
  /** Handles listOrders. */
  async listOrders(params?: {
    user_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Order[]; total: number }>> {
    return apiClient.get<{ items: Order[]; total: number }>("/api/v1/orders", {
      params,
      errorPrefix: "Failed to list orders",
    });
  },

  /** Handles getOrder. */
  async getOrder(id: string): Promise<ApiResult<Order>> {
    return apiClient.get<Order>(`/api/v1/orders/${id}`, {
      errorPrefix: "Failed to get order",
    });
  },

  /** Handles createOrder. */
  async createOrder(data: CreateOrderRequest): Promise<ApiResult<Order>> {
    return apiClient.post<Order>("/api/v1/orders", data, {
      errorPrefix: "Failed to create order",
    });
  },

  /** Handles updateOrderStatus. */
  async updateOrderStatus(
    id: string,
    data: UpdateOrderStatusRequest,
  ): Promise<ApiResult<Order>> {
    return apiClient.put<Order>(`/api/v1/orders/${id}/status`, data, {
      errorPrefix: "Failed to update order status",
    });
  },

  /** Handles deleteOrder. */
  async deleteOrder(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/orders/${id}`, {
      errorPrefix: "Failed to delete order",
    });
  },

  // Order Items
  /** Handles listOrderItems. */
  async listOrderItems(params?: {
    order_id?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: OrderItem[]; total: number }>> {
    return apiClient.get<{ items: OrderItem[]; total: number }>(
      "/api/v1/order-items",
      {
        params,
        errorPrefix: "Failed to list order items",
      },
    );
  },

  /** Handles getOrderItem. */
  async getOrderItem(id: string): Promise<ApiResult<OrderItem>> {
    return apiClient.get<OrderItem>(`/api/v1/order-items/${id}`, {
      errorPrefix: "Failed to get order item",
    });
  },

  /** Handles createOrderItem. */
  async createOrderItem(
    data: CreateOrderItemRequest,
  ): Promise<ApiResult<OrderItem>> {
    return apiClient.post<OrderItem>("/api/v1/order-items", data, {
      errorPrefix: "Failed to create order item",
    });
  },

  /** Handles updateOrderItem. */
  async updateOrderItem(
    id: string,
    data: UpdateOrderItemRequest,
  ): Promise<ApiResult<OrderItem>> {
    return apiClient.put<OrderItem>(`/api/v1/order-items/${id}`, data, {
      errorPrefix: "Failed to update order item",
    });
  },

  /** Handles deleteOrderItem. */
  async deleteOrderItem(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/order-items/${id}`, {
      errorPrefix: "Failed to delete order item",
    });
  },
};
