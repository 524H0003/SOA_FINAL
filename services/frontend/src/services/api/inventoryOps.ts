/**
 * Inventory Shelf-Life (UC-039), Waste Disposal (UC-040), Suppliers & Purchase
 * Orders (UC-043) API module aligned with Phase 3 `inventory-service`.
 */

import { apiClient, type ApiResult } from "./client";

/** Supplier record returned by /api/v1/suppliers. */
export interface ApiSupplier {
  /** Supplier UUID. */
  readonly id: string;
  /** Supplier company name. */
  readonly name: string;
  /** Contact phone. */
  readonly phone?: string | null;
  /** Supplied food category. */
  readonly category?: string | null;
  /** Contract reference code. */
  readonly contract_code?: string | null;
  /** Active status. */
  readonly is_active: boolean;
}

/** Purchase order record returned by /api/v1/purchase-orders. */
export interface ApiPurchaseOrder {
  /** Purchase order UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Supplier UUID. */
  readonly supplier_id: string;
  /** Lifecycle status e.g. PENDING, RECEIVED, CANCELLED. */
  readonly status: string;
  /** Expected delivery date. */
  readonly expected_date?: string | null;
  /** Order notes. */
  readonly note?: string | null;
  /** Creation timestamp. */
  readonly created_at: string;
}

/** Shelf-life prep batch template returned by /api/v1/shelf-life/templates. */
export interface ApiPrepTemplate {
  /** Template UUID. */
  readonly id: string;
  /** Semi-finished prep name. */
  readonly name: string;
  /** Primary ingredient UUID. */
  readonly source_ingredient_id: string;
  /** Output unit. */
  readonly unit: string;
  /** Standard shelf life in hours. */
  readonly prep_shelf_life_hours: number;
}

/** Shelf-life label returned by /api/v1/shelf-life/labels. */
export interface ApiShelfLifeLabel {
  /** Label UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Label type RAW_OPENED | PREP_BATCH. */
  readonly label_type: string;
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Item display name. */
  readonly item_name: string;
  /** Batch quantity note. */
  readonly batch_qty_label: string;
  /** Deducted stock quantity. */
  readonly deduct_stock_qty: number | string;
  /** Measurement unit. */
  readonly unit: string;
  /** Start ISO timestamp. */
  readonly started_at: string;
  /** Effective expiry ISO timestamp. */
  readonly effective_expiry_at: string;
  /** Status ACTIVE | PENDING_DISPOSAL | DISPOSED | CANCELLED. */
  readonly status: string;
  /** Creator display name. */
  readonly created_by: string;
}

/** Waste disposal audit record returned by /api/v1/waste-disposals. */
export interface ApiWasteDisposal {
  /** Disposal UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Quantity disposed. */
  readonly quantity: number | string;
  /** Reason category. */
  readonly reason_category: string;
  /** Detailed explanation. */
  readonly reason_detail?: string | null;
  /** Staff who confirmed disposal. */
  readonly created_by?: string | null;
  /** Creation timestamp. */
  readonly created_at: string;
}

/** Inventory shelf-life, waste, supplier, and purchase order API adapter. */
export const inventoryOpsApi = {
  /** Lists signed suppliers (UC-043). */
  async listSuppliers(): Promise<ApiResult<readonly ApiSupplier[]>> {
    return apiClient.get<readonly ApiSupplier[]>("/api/v1/suppliers", {
      errorPrefix: "Failed to list suppliers",
    });
  },

  /** Registers a new supplier (UC-043). */
  async createSupplier(data: {
    readonly name: string;
    readonly phone: string;
    readonly category: string;
    readonly contract_code: string;
  }): Promise<ApiResult<ApiSupplier>> {
    return apiClient.post<ApiSupplier>("/api/v1/suppliers", data, {
      errorPrefix: "Failed to add supplier",
    });
  },

  /** Lists purchase orders (UC-043). */
  async listPurchaseOrders(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiPurchaseOrder[]>> {
    return apiClient.get<readonly ApiPurchaseOrder[]>(
      "/api/v1/purchase-orders",
      { params, errorPrefix: "Failed to list purchase orders" },
    );
  },

  /** Creates a new supplier purchase order (UC-043). */
  async createPurchaseOrder(data: {
    readonly branch_id: string;
    readonly supplier_id: string;
    readonly expected_date: string;
    readonly note?: string;
    readonly items: readonly {
      readonly ingredient_id: string;
      readonly ordered_quantity: number;
      readonly unit_cost: number;
    }[];
  }): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>("/api/v1/purchase-orders", data, {
      errorPrefix: "Failed to create purchase order",
    });
  },

  /** Receives actual hand-counted PO quantities into warehouse stock (UC-043). */
  async receivePurchaseOrder(
    poId: string,
    items: readonly {
      readonly ingredient_id: string;
      readonly received_quantity: number;
      readonly expiry_date?: string;
    }[],
  ): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>(
      `/api/v1/purchase-orders/${poId}/receive`,
      { items },
      { errorPrefix: "Failed to receive purchase order" },
    );
  },

  /** Cancels a pending purchase order (UC-043). */
  async cancelPurchaseOrder(poId: string): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>(
      `/api/v1/purchase-orders/${poId}/cancel`,
      {},
      { errorPrefix: "Failed to cancel purchase order" },
    );
  },

  /** Updates ingredient shelf-life rule (UC-039). */
  async updateShelfLifeRule(
    ingredientId: string,
    data: {
      readonly opened_shelf_life_hours: number;
      readonly primary_expiry_date?: string;
    },
  ): Promise<ApiResult<Record<string, unknown>>> {
    return apiClient.patch<Record<string, unknown>>(
      `/api/v1/shelf-life/rules/${ingredientId}`,
      data,
      { errorPrefix: "Failed to update shelf-life rule" },
    );
  },

  /** Updates thermal sticker layout config (UC-039). */
  async updateLabelTemplateConfig(data: {
    readonly header_title: string;
    readonly show_type_badge: boolean;
    readonly show_started_at: boolean;
    readonly show_created_by: boolean;
    readonly storage_note: string;
  }): Promise<ApiResult<Record<string, unknown>>> {
    return apiClient.put<Record<string, unknown>>(
      "/api/v1/shelf-life/label-config",
      data,
      { errorPrefix: "Failed to update label template config" },
    );
  },

  /** Lists semi-finished prep batch templates (UC-039). */
  async listPrepTemplates(): Promise<ApiResult<readonly ApiPrepTemplate[]>> {
    return apiClient.get<readonly ApiPrepTemplate[]>(
      "/api/v1/shelf-life/templates",
      { errorPrefix: "Failed to list prep templates" },
    );
  },

  /** Creates or updates a semi-finished prep template (UC-039). */
  async createPrepTemplate(data: {
    readonly name: string;
    readonly source_ingredient_id: string;
    readonly unit: string;
    readonly prep_shelf_life_hours: number;
  }): Promise<ApiResult<ApiPrepTemplate>> {
    return apiClient.post<ApiPrepTemplate>(
      "/api/v1/shelf-life/templates",
      data,
      { errorPrefix: "Failed to save prep template" },
    );
  },

  /** Lists active and historical shelf-life labels (UC-039). */
  async listShelfLifeLabels(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiShelfLifeLabel[]>> {
    return apiClient.get<readonly ApiShelfLifeLabel[]>(
      "/api/v1/shelf-life/labels",
      { params, errorPrefix: "Failed to list shelf-life labels" },
    );
  },

  /** Opens a raw ingredient package and prints a secondary label (UC-039). */
  async openPackageLabel(data: {
    readonly ingredient_id: string;
    readonly batch_qty_label: string;
    readonly deduct_stock_qty: number;
    readonly staff_name: string;
  }): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      "/api/v1/shelf-life/labels/open-package",
      data,
      { errorPrefix: "Failed to create opened package label" },
    );
  },

  /** Records a semi-finished prep batch and prints a label (UC-039). */
  async createPrepBatchLabel(data: {
    readonly template_id: string;
    readonly batch_qty_label: string;
    readonly deduct_stock_qty: number;
    readonly staff_name: string;
  }): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      "/api/v1/shelf-life/labels/prep-batch",
      data,
      { errorPrefix: "Failed to create prep batch label" },
    );
  },

  /** Reports an expired label for manager disposal approval (UC-039). */
  async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      `/api/v1/shelf-life/labels/${labelId}/report-disposal`,
      { disposal_note: disposalNote },
      { errorPrefix: "Failed to report label for disposal" },
    );
  },

  /** Approves disposal of a reported shelf-life batch (UC-039/UC-040). */
  async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      `/api/v1/shelf-life/labels/${labelId}/approve-disposal`,
      { manager_name: managerName },
      { errorPrefix: "Failed to approve label disposal" },
    );
  },

  /** Cancels an erroneously printed label by Admin (UC-039). */
  async cancelLabel(
    labelId: string,
    adminName: string,
  ): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      `/api/v1/shelf-life/labels/${labelId}/cancel`,
      { admin_name: adminName },
      { errorPrefix: "Failed to cancel shelf-life label" },
    );
  },

  /** Lists physical waste disposal records (UC-040). */
  async listWasteDisposals(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiWasteDisposal[]>> {
    return apiClient.get<readonly ApiWasteDisposal[]>(
      "/api/v1/waste-disposals",
      { params, errorPrefix: "Failed to list waste disposals" },
    );
  },

  /** Records physical stock waste/spoilage disposal (UC-040). */
  async recordWasteDisposal(data: {
    readonly branch_id: string;
    readonly ingredient_id: string;
    readonly quantity: number;
    readonly reason_category: string;
    readonly reason_detail: string;
    readonly staff_name: string;
  }): Promise<ApiResult<ApiWasteDisposal>> {
    return apiClient.post<ApiWasteDisposal>("/api/v1/waste-disposals", data, {
      errorPrefix: "Failed to record waste disposal",
    });
  },
};
