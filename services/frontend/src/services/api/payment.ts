/** Payment API module. Provides typed methods for payment operations. */

import { apiClient, type ApiResult } from "./client";

/** Payment types */
export interface Payment {
  readonly id: string;
  readonly order_id: string;
  readonly amount: number;
  readonly payment_method: "cash" | "card" | "online" | "voucher";
  readonly transaction_id: string | null;
  readonly status: "pending" | "completed" | "failed" | "refunded";
  readonly paid_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/** Describes the CreatePaymentRequest interface. */
export interface CreatePaymentRequest {
  readonly order_id: string;
  readonly amount: number;
  readonly payment_method: "cash" | "card" | "online" | "voucher";
  readonly transaction_id?: string;
}

/** Describes the UpdatePaymentRequest interface. */
export interface UpdatePaymentRequest {
  readonly status?: "pending" | "completed" | "failed" | "refunded";
  readonly transaction_id?: string;
}

/** Payment API */
export const paymentApi = {
  /** Handles listPayments. */
  async listPayments(params?: {
    order_id?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<ApiResult<{ items: Payment[]; total: number }>> {
    return apiClient.get<{ items: Payment[]; total: number }>(
      "/api/v1/payments",
      {
        params,
        errorPrefix: "Failed to list payments",
      },
    );
  },

  /** Handles getPayment. */
  async getPayment(id: string): Promise<ApiResult<Payment>> {
    return apiClient.get<Payment>(`/api/v1/payments/${id}`, {
      errorPrefix: "Failed to get payment",
    });
  },

  /** Handles getPaymentByOrder. */
  async getPaymentByOrder(orderId: string): Promise<ApiResult<Payment>> {
    return apiClient.get<Payment>(`/api/v1/payments/order/${orderId}`, {
      errorPrefix: "Failed to get payment by order",
    });
  },

  /** Handles getPaymentByTransaction. */
  async getPaymentByTransaction(
    transactionId: string,
  ): Promise<ApiResult<Payment>> {
    return apiClient.get<Payment>(
      `/api/v1/payments/transaction/${transactionId}`,
      {
        errorPrefix: "Failed to get payment by transaction",
      },
    );
  },

  /** Handles createPayment. */
  async createPayment(data: CreatePaymentRequest): Promise<ApiResult<Payment>> {
    return apiClient.post<Payment>("/api/v1/payments", data, {
      errorPrefix: "Failed to create payment",
    });
  },

  /** Handles updatePayment. */
  async updatePayment(
    id: string,
    data: UpdatePaymentRequest,
  ): Promise<ApiResult<Payment>> {
    return apiClient.put<Payment>(`/api/v1/payments/${id}`, data, {
      errorPrefix: "Failed to update payment",
    });
  },

  /** Handles completePayment. */
  async completePayment(id: string): Promise<ApiResult<Payment>> {
    return apiClient.put<Payment>(
      `/api/v1/payments/${id}/complete`,
      undefined,
      {
        errorPrefix: "Failed to complete payment",
      },
    );
  },

  /** Handles deletePayment. */
  async deletePayment(id: string): Promise<ApiResult<void>> {
    return apiClient.delete<void>(`/api/v1/payments/${id}`, {
      errorPrefix: "Failed to delete payment",
    });
  },
};
