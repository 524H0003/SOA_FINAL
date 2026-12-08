/**
 * Order & KDS Service API module aligned with Phase 4 endpoints
 * (`UC-013`..`UC-018`).
 */

import { apiClient, type ApiResult } from "./client";

/** Order line item returned by Order Service. */
export interface ApiOrderItem {
  /** Line item UUID. */
  readonly id: string;
  /** Parent order UUID. */
  readonly order_id: string;
  /** Menu item UUID. */
  readonly menu_item_id: string;
  /** Snapshot dish name. */
  readonly menu_item_name: string;
  /** Kitchen station HOT_POT | COLD_PREP | BAR. */
  readonly station: string;
  /** Optional chosen modifier label. */
  readonly modifier_name?: string | null;
  /** BOM multiplier. */
  readonly quantity_factor: number | string;
  /** Ordered quantity. */
  readonly quantity: number;
  /** Unit price in VND. */
  readonly unit_price: number | string;
  /** Optional kitchen note. */
  readonly item_note?: string | null;
  /** Line lifecycle: PENDING | READY | DELIVERED. */
  readonly status?: string;
  /** Whether KDS marked this line ready. */
  readonly is_ready: boolean;
}

/** Order round snapshot returned by Order Service. */
export interface ApiOrder {
  /** Order UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Table UUID or null. */
  readonly table_id?: string | null;
  /** Session UUID or null. */
  readonly session_id?: string | null;
  /** Round sequence number within the session. */
  readonly round_number: number;
  /**
   * Backend lifecycle state e.g. PENDING, INVENTORY_RESERVED, CONFIRMED,
   * SERVED.
   */
  readonly status: string;
  /** Subtotal before discount. */
  readonly subtotal_amount: number | string;
  /** Discount applied. */
  readonly discount_amount: number | string;
  /** VAT amount. */
  readonly tax_amount: number | string;
  /** Final payable total. */
  readonly total_amount: number | string;
  /** Active quote version number. */
  readonly quote_version: number;
  /** Optional active quote snapshot with applied voucher code. */
  readonly active_quote?: {
    readonly voucher_code?: string | null;
  } | null;
  /** BR-011 payment confirmation flag. */
  readonly payment_succeeded: boolean;
  /** BR-011 stock consumption flag. */
  readonly stock_consumed: boolean;
  /** Order line items. */
  readonly items: readonly ApiOrderItem[];
  /** ISO creation timestamp. */
  readonly created_at: string;
}

/** Order & KDS HTTP API adapter. */
export const orderApi = {
  /** Lists orders filtered by branch, session, or status (UC-017). */
  async listOrders(params?: {
    readonly branch_id?: string;
    readonly session_id?: string;
    readonly status?: string;
  }): Promise<ApiResult<readonly ApiOrder[]>> {
    return apiClient.get<readonly ApiOrder[]>("/api/v1/orders", {
      params,
      errorPrefix: "Failed to list orders",
    });
  },

  /** Fetches a single order round detail (UC-017). */
  async getOrder(orderId: string): Promise<ApiResult<ApiOrder>> {
    return apiClient.get<ApiOrder>(`/api/v1/orders/${orderId}`, {
      errorPrefix: "Failed to get order",
    });
  },

  /**
   * Adds a dish line into the active pending round or opens a new round
   * (UC-013).
   */
  async addOrderItem(
    data: {
      readonly order_id?: string;
      readonly branch_id?: string;
      readonly table_id?: string;
      readonly session_id?: string;
      readonly menu_item_id: string;
      readonly quantity: number;
      readonly modifier_name?: string;
      readonly item_note?: string;
      readonly new_round?: boolean;
    },
    qrToken?: string,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>("/api/v1/orders/items", data, {
      qrToken,
      errorPrefix: "Failed to add order item",
    });
  },

  /**
   * Locks prices, reserves BOM stock & optional voucher, and saves quote
   * (UC-014).
   */
  async finalizeQuote(
    data: { readonly order_id: string; readonly voucher_code?: string | null },
    idempotencyKey?: string,
    qrToken?: string,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>("/api/v1/orders/quote", data, {
      idempotencyKey,
      qrToken,
      errorPrefix: "Failed to lock order quote",
    });
  },

  /** Requotes an unlocked order with updated items and/or voucher code (UC-014). */
  async requoteOrder(
    orderId: string,
    data: {
      readonly items: readonly {
        readonly menu_item_id: string;
        readonly quantity: number;
        readonly modifier_name?: string | null;
        readonly item_note?: string | null;
      }[];
      readonly voucher_code?: string | null;
      readonly expected_quote_version?: number | null;
    },
    idempotencyKey?: string,
    qrToken?: string,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>(`/api/v1/orders/${orderId}/requote`, data, {
      idempotencyKey,
      qrToken,
      errorPrefix: "Failed to requote order",
    });
  },

  /** Cancels an unpaid order and releases unconsumed holds (UC-016). */
  async cancelOrder(
    orderId: string,
    reason?: string,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>(
      `/api/v1/orders/${orderId}/cancel`,
      { reason: reason ?? "user_cancelled" },
      { errorPrefix: "Failed to cancel order" },
    );
  },

  /** Lists KDS kitchen queue orders by branch and station (UC-018). */
  async listKitchenOrders(params?: {
    readonly branch_id?: string;
    readonly station?: string;
  }): Promise<ApiResult<readonly ApiOrder[]>> {
    return apiClient.get<readonly ApiOrder[]>("/api/v1/orders/kitchen", {
      params,
      errorPrefix: "Failed to list kitchen queue",
    });
  },

  /** Toggles individual KDS dish line ready state (UC-018). */
  async markLineReady(
    orderId: string,
    lineIndex: number,
    isReady: boolean = true,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.patch<ApiOrder>(
      `/api/v1/orders/${orderId}/lines/${lineIndex}/ready`,
      { is_ready: isReady },
      { errorPrefix: "Failed to toggle dish ready state" },
    );
  },

  /** Marks one ready line (or all ready lines) delivered to the table. */
  async deliverLines(
    orderId: string,
    lineIndex?: number,
  ): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>(
      `/api/v1/orders/${orderId}/deliver`,
      lineIndex === undefined ? {} : { line_index: lineIndex },
      { errorPrefix: "Failed to deliver dishes" },
    );
  },

  /** Marks a CONFIRMED kitchen ticket SERVED and emits OrderReady (UC-018). */
  async serveOrder(orderId: string): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>(
      `/api/v1/orders/${orderId}/serve`,
      {},
      { errorPrefix: "Failed to mark order served" },
    );
  },

  /** Marks a SERVED order COMPLETED after table delivery (UC-018). */
  async completeOrder(orderId: string): Promise<ApiResult<ApiOrder>> {
    return apiClient.post<ApiOrder>(
      `/api/v1/orders/${orderId}/complete`,
      {},
      { errorPrefix: "Failed to complete order" },
    );
  },
};
