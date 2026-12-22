/**
 * Payment & Tip Pool API module aligned with Phase 5 `payment-service`
 * (`UC-028`..`UC-032`, `UC-044`).
 */

import { apiClient, type ApiResult } from "./client";

/** Payment attempt returned by /api/v1/payments/attempts and /transactions. */
export interface ApiPaymentAttempt {
  /** Attempt UUID. */
  readonly id: string;
  /** Primary order UUID. */
  readonly order_id: string;
  /** Optional session settlement UUID. */
  readonly settlement_id?: string | null;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Session UUID or null. */
  readonly session_id?: string | null;
  /** Total payable amount (food + tip). */
  readonly amount: number | string;
  /** Separated tip amount (BR-023). */
  readonly tip_amount: number | string;
  /** Payment method e.g. ONLINE_SEPAY, CASH. */
  readonly method: string;
  /** Provider name e.g. sepay, cash. */
  readonly provider: string;
  /** Unique reconciliation reference e.g. LALC... */
  readonly reference_code: string;
  /** Payment status e.g. PENDING, PENDING_CASH, SUCCEEDED, RECONCILING. */
  readonly status: string;
  /** Server-generated SePay VietQR image URL for online methods. */
  readonly qr_url?: string | null;
  /** Bank code for transfer display. */
  readonly bank_code?: string | null;
  /** Bank account number. */
  readonly account_number?: string | null;
  /** Creation ISO timestamp. */
  readonly created_at: string;
}

/** Verified payment outcome returned by cash or result confirmation. */
export interface ApiPaymentResult {
  /** Result UUID. */
  readonly id: string;
  /** Attempt UUID. */
  readonly attempt_id: string;
  /** Outcome status SUCCEEDED | FAILED | RECONCILING. */
  readonly status: string;
  /** Issued receipt number e.g. RCP-... */
  readonly receipt_no?: string | null;
  /** Whether session was auto-closed on UC-044 close_session=true. */
  readonly session_closed?: boolean | null;
  /** Non-fatal warning e.g. kitchen_incomplete_session_kept_open. */
  readonly warning?: string | null;
}

/** Consolidated table session settlement response (UC-044). */
export interface ApiSessionSettlement {
  /** Settlement UUID. */
  readonly id: string;
  /** Dining session UUID. */
  readonly session_id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** All settled order UUIDs. */
  readonly order_ids: readonly string[];
  /** Food subtotal strictly separated from tip (BR-023). */
  readonly food_total: number | string;
  /** Tip Pool allocation amount. */
  readonly tip_amount: number | string;
  /** Total collected (food_total + tip_amount). */
  readonly payable_total: number | string;
  /** Whether session close is requested after payment. */
  readonly close_session: boolean;
  /** Settlement lifecycle status. */
  readonly status: string;
  /** Consolidated payment attempt with VietQR details. */
  readonly attempt: ApiPaymentAttempt;
}

/** Tip Pool ledger summary returned by GET /api/v1/payments/tips. */
export interface ApiTipPool {
  /** Branch filter UUID. */
  readonly branch_id?: string | null;
  /** Total accumulated tips in VND. */
  readonly total_tips: number | string;
  /** Number of tip records. */
  readonly count: number;
  /** Individual tip records. */
  readonly records: readonly {
    readonly id: string;
    readonly attempt_id: string;
    readonly branch_id: string;
    readonly amount: number | string;
    readonly recorded_at: string;
  }[];
}

/** Payment Service HTTP API adapter. */
export const paymentApi = {
  /** Creates an idempotent single-order payment attempt (UC-028). */
  async createAttempt(
    data: {
      readonly order_id: string;
      readonly method: "ONLINE_SEPAY" | "BANK_TRANSFER" | "CASH" | "E_WALLET";
      readonly tip_amount?: number;
    },
    idempotencyKey?: string,
  ): Promise<ApiResult<ApiPaymentAttempt>> {
    return apiClient.post<ApiPaymentAttempt>(
      "/api/v1/payments/attempts",
      data,
      { idempotencyKey, errorPrefix: "Failed to create payment attempt" },
    );
  },

  /** Confirms counter cash payment with PAYMENT_MAN role (UC-030). */
  async confirmCashPayment(data: {
    readonly attempt_id?: string;
    readonly order_id?: string;
    readonly cash_received: number;
  }): Promise<ApiResult<ApiPaymentResult>> {
    return apiClient.post<ApiPaymentResult>("/api/v1/payments/cash", data, {
      errorPrefix: "Failed to confirm cash payment",
    });
  },

  /** Creates a consolidated table session settlement with optional tip (UC-044). */
  async createSessionSettlement(
    data: {
      readonly session_id: string;
      readonly method: "ONLINE_SEPAY" | "BANK_TRANSFER" | "CASH" | "E_WALLET";
      readonly tip_amount?: number;
      readonly close_session?: boolean;
    },
    idempotencyKey?: string,
  ): Promise<ApiResult<ApiSessionSettlement>> {
    return apiClient.post<ApiSessionSettlement>(
      "/api/v1/payments/session-settlement",
      data,
      { idempotencyKey, errorPrefix: "Failed to settle table session" },
    );
  },

  /** Queries payment transactions by order, branch, session, or status (UC-032). */
  async listTransactions(params?: {
    readonly order_id?: string;
    readonly branch_id?: string;
    readonly session_id?: string;
    readonly status?: string;
  }): Promise<ApiResult<readonly ApiPaymentAttempt[]>> {
    return apiClient.get<readonly ApiPaymentAttempt[]>(
      "/api/v1/payments/transactions",
      { params, errorPrefix: "Failed to list transactions" },
    );
  },

  /** Queries the separated Tip Pool ledger (UC-044 / BR-023). */
  async listTips(params?: {
    readonly branch_id?: string;
    readonly from?: string;
    readonly to?: string;
  }): Promise<ApiResult<ApiTipPool>> {
    return apiClient.get<ApiTipPool>("/api/v1/payments/tips", {
      params,
      errorPrefix: "Failed to load tip pool",
    });
  },
};
