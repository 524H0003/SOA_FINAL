/**
 * Inventory Shelf-Life (UC-038), Waste Disposal (UC-039), Suppliers & Purchase
 * Orders (UC-042) API module aligned with Phase 3 `inventory-service`.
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
  /** Default primary supplier flag. */
  readonly is_primary?: boolean;
  /** Ordered list of backup supplier IDs. */
  readonly backup_supplier_ids?: readonly string[];
}

/** Supplier external SKU mapping record. */
export interface ApiSupplierSku {
  readonly id: string;
  readonly supplier_id: string;
  readonly ingredient_id: string;
  readonly supplier_sku: string;
  readonly supplier_item_name?: string | null;
}

/** Purchase order line item returned inside ApiPurchaseOrder.lines. */
export interface ApiPurchaseOrderLine {
  /** Line UUID. */
  readonly id?: string;
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Optional snapshot ingredient name. */
  readonly ingredient_name?: string | null;
  /** Supplier SKU code saved on purchase order line. */
  readonly supplier_sku?: string | null;
  /** Optional supplier catalog item name. */
  readonly supplier_item_name?: string | null;
  /** Measurement unit. */
  readonly unit: string;
  /** Ordered quantity. */
  readonly ordered_qty: number | string;
  /** Received quantity. */
  readonly received_qty?: number | string;
  /** Negotiated unit cost in VND. */
  readonly unit_cost: number | string;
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
  /** Order date YYYY-MM-DD. */
  readonly order_date?: string | null;
  /** Expected delivery date. */
  readonly expected_date?: string | null;
  /** Received timestamp when RECEIVED. */
  readonly received_at?: string | null;
  /** Canonical backend order note. */
  readonly order_note?: string | null;
  /** Legacy order notes alias. */
  readonly note?: string | null;
  /** Purchase order line items. */
  readonly lines?: readonly ApiPurchaseOrderLine[];
  /** Creation timestamp. */
  readonly created_at: string;
}

/** Shelf-life prep batch template returned by /api/v1/shelf-life/templates. */
export interface ApiPrepTemplate {
  /** Template UUID. */
  readonly id: string;
  /** Semi-finished prep name. */
  readonly name: string;
  /** Primary ingredient UUID (optional). */
  readonly source_ingredient_id?: string | null;
  /** Output unit. */
  readonly unit: string;
  /** Standard shelf life in hours. */
  readonly prep_shelf_life_hours: number;
  /** Storage temperature/condition. */
  readonly storage_condition?: string | null;
  readonly code?: string | null;
  readonly is_active?: boolean;
  readonly updated_at?: string | null;
}

/** Shelf-life rule summary returned inside GET /api/v1/shelf-life/items. */
export interface ApiShelfLifeRule {
  /** Rule UUID. */
  readonly id: string;
  /** Target ingredient UUID. */
  readonly ingredient_id: string;
  /** Secondary shelf life hours. */
  readonly shelf_life_hours: number;
}

/** Shelf-life label returned by /api/v1/shelf-life/labels & /items. */
export interface ApiShelfLifeLabel {
  /** Label UUID. */
  readonly id: string;
  /** Branch UUID. */
  readonly branch_id: string;
  /** Label type RAW_OPENED | PREP_BATCH. */
  readonly label_type: string;
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Optional item display name. */
  readonly item_name?: string;
  /** Batch quantity note. */
  readonly batch_qty_label: string;
  /** Deducted stock quantity. */
  readonly deduct_stock_qty: number | string;
  /** Optional measurement unit. */
  readonly unit?: string;
  /** Legacy start ISO timestamp. */
  readonly started_at?: string;
  /** Backend prepared timestamp. */
  readonly prepared_at?: string;
  /** Effective expiry ISO timestamp. */
  readonly effective_expiry_at: string;
  /** Status ACTIVE | PENDING_DISPOSAL | DISPOSED | CANCELLED. */
  readonly status: string;
  /** Legacy creator display name. */
  readonly created_by?: string;
  /** Backend printer user id. */
  readonly printed_by?: string;
  /** Optional disposal reason reported by kitchen staff. */
  readonly disposal_note?: string | null;
  /** Timestamp when disposal was reported. */
  readonly reported_at?: string | null;
  /** Timestamp when disposal was approved. */
  readonly disposed_at?: string | null;
  /** Latest update ISO timestamp. */
  readonly updated_at?: string | null;
}

/** Aggregated catalog response returned by GET /api/v1/shelf-life/items. */
interface ApiShelfLifeCatalog {
  readonly rules: readonly ApiShelfLifeRule[];
  readonly prep_templates: readonly ApiPrepTemplate[];
  readonly labels: readonly ApiShelfLifeLabel[];
}

/** Resolves branch_id from payload override or stored activeBranchId. */
function resolveShelfLifeBranchId(branchId?: string): string {
  if (branchId && branchId.trim().length > 0) {
    return branchId;
  }
  return typeof window !== "undefined"
    ? (window.localStorage.getItem("activeBranchId") ?? "")
    : "";
}

/** Waste disposal audit record returned by /api/v1/waste-disposals. */
export interface ApiWasteDisposal {
  /** Disposal UUID. */
  readonly id: string;
  /** Optional branch UUID. */
  readonly branch_id?: string;
  /** Warehouse UUID where waste occurred. */
  readonly warehouse_id?: string;
  /** Ingredient UUID. */
  readonly ingredient_id: string;
  /** Quantity disposed. */
  readonly quantity: number | string;
  /** Unit cost snapshot in VND. */
  readonly unit_cost?: number | string;
  /** Monetary loss value in VND. */
  readonly loss_value?: number | string;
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
  /** Lists signed suppliers (UC-042). */
  async listSuppliers(): Promise<ApiResult<readonly ApiSupplier[]>> {
    return apiClient.get<readonly ApiSupplier[]>("/api/v1/suppliers", {
      errorPrefix: "Failed to list suppliers",
    });
  },

  /** Registers a new supplier (UC-042). */
  async createSupplier(data: {
    readonly name: string;
    readonly phone: string;
    readonly category: string;
    readonly contract_code: string;
    readonly is_primary?: boolean;
    readonly backup_supplier_ids?: readonly string[];
  }): Promise<ApiResult<ApiSupplier>> {
    return apiClient.post<ApiSupplier>("/api/v1/suppliers", data, {
      errorPrefix: "Failed to add supplier",
    });
  },

  /**
   * Updates supplier metadata / primary & backup configuration
   * (SUPPLIER_MANAGE).
   */
  async updateSupplier(
    supplierId: string,
    data: {
      readonly name?: string;
      readonly phone?: string;
      readonly category?: string;
      readonly is_active?: boolean;
      readonly is_primary?: boolean;
      readonly backup_supplier_ids?: readonly string[];
    },
  ): Promise<ApiResult<ApiSupplier>> {
    return apiClient.patch<ApiSupplier>(
      `/api/v1/suppliers/${supplierId}`,
      data,
      {
        errorPrefix: "Failed to update supplier",
      },
    );
  },

  /** Lists supplier SKU mappings to internal ingredients. */
  async listSupplierSkus(
    supplierId: string,
  ): Promise<ApiResult<readonly ApiSupplierSku[]>> {
    return apiClient.get<readonly ApiSupplierSku[]>(
      `/api/v1/suppliers/${supplierId}/skus`,
      { errorPrefix: "Failed to list supplier SKUs" },
    );
  },

  /** Lists all active supplier-to-ingredient SKU mappings across suppliers. */
  async listAllSupplierSkus(): Promise<ApiResult<readonly ApiSupplierSku[]>> {
    return apiClient.get<readonly ApiSupplierSku[]>("/api/v1/suppliers/skus", {
      errorPrefix: "Failed to list all supplier SKUs",
    });
  },

  /** Creates or updates a supplier SKU -> internal ingredient_id mapping. */
  async upsertSupplierSku(
    supplierId: string,
    data: {
      readonly ingredient_id: string;
      readonly supplier_sku: string;
      readonly supplier_item_name?: string | null;
    },
  ): Promise<ApiResult<ApiSupplierSku>> {
    return apiClient.post<ApiSupplierSku>(
      `/api/v1/suppliers/${supplierId}/skus`,
      data,
      { errorPrefix: "Failed to upsert supplier SKU" },
    );
  },

  /** Lists purchase orders (UC-042). */
  async listPurchaseOrders(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiPurchaseOrder[]>> {
    return apiClient.get<readonly ApiPurchaseOrder[]>(
      "/api/v1/purchase-orders",
      { params, errorPrefix: "Failed to list purchase orders" },
    );
  },

  /** Creates a new supplier purchase order (UC-042). */
  async createPurchaseOrder(data: {
    readonly branch_id: string;
    readonly supplier_id: string;
    readonly order_date?: string;
    readonly expected_date?: string;
    readonly order_note?: string;
    readonly lines: readonly {
      readonly ingredient_id: string;
      readonly supplier_sku?: string;
      readonly supplier_item_name?: string;
      readonly unit: string;
      readonly ordered_qty: number;
      readonly unit_cost: number;
    }[];
  }): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>("/api/v1/purchase-orders", data, {
      errorPrefix: "Failed to create purchase order",
    });
  },

  /** Receives actual hand-counted PO quantities into warehouse stock (UC-042). */
  async receivePurchaseOrder(
    poId: string,
    payload: {
      readonly document_no: string;
      readonly lines: readonly {
        readonly ingredient_id: string;
        readonly received_qty: number;
        readonly lot_no: string;
        readonly expiry_date: string;
      }[];
    },
  ): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>(
      `/api/v1/purchase-orders/${poId}/receive`,
      payload,
      { errorPrefix: "Failed to receive purchase order" },
    );
  },

  /** Cancels a pending purchase order (UC-042). */
  async cancelPurchaseOrder(
    poId: string,
  ): Promise<ApiResult<ApiPurchaseOrder>> {
    return apiClient.post<ApiPurchaseOrder>(
      `/api/v1/purchase-orders/${poId}/cancel`,
      {},
      { errorPrefix: "Failed to cancel purchase order" },
    );
  },

  /** Updates ingredient shelf-life rule (UC-038). */
  async updateShelfLifeRule(
    ingredientId: string,
    data: {
      readonly opened_shelf_life_hours: number;
      readonly primary_expiry_date?: string;
      readonly storage_condition?: string;
      readonly is_active?: boolean;
      readonly specification?: string | null;
      readonly usage_instructions?: string | null;
      readonly image_url?: string | null;
    },
  ): Promise<ApiResult<Record<string, unknown>>> {
    const payload: Record<string, unknown> = {
      ingredient_id: ingredientId,
      shelf_life_hours: data.opened_shelf_life_hours,
    };
    if (data.primary_expiry_date) {
      payload.primary_expiry_date = data.primary_expiry_date;
    }
    if (data.storage_condition) {
      payload.storage_condition = data.storage_condition;
    }
    if (data.is_active !== undefined) {
      payload.is_active = data.is_active;
    }
    if (data.specification !== undefined) {
      payload.specification = data.specification;
    }
    if (data.usage_instructions !== undefined) {
      payload.usage_instructions = data.usage_instructions;
    }
    if (data.image_url !== undefined) {
      payload.image_url = data.image_url;
    }
    return apiClient.put<Record<string, unknown>>(
      "/api/v1/shelf-life/rules",
      payload,
      { errorPrefix: "Failed to update shelf-life rule" },
    );
  },

  /** Updates thermal sticker layout config (UC-038). */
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

  /** Lists semi-finished prep batch templates via GET /api/v1/shelf-life/items. */
  async listPrepTemplates(): Promise<ApiResult<readonly ApiPrepTemplate[]>> {
    const res = await apiClient.get<ApiShelfLifeCatalog>(
      "/api/v1/shelf-life/items",
      { errorPrefix: "Failed to list prep templates" },
    );
    if (!res.ok) {
      return res;
    }
    return { ok: true, data: res.data.prep_templates };
  },

  /** Creates or updates a semi-finished prep template (UC-038). */
  async createPrepTemplate(data: {
    readonly template_id?: string;
    readonly name: string;
    readonly source_ingredient_id?: string | null;
    readonly unit: string;
    readonly prep_shelf_life_hours: number;
    readonly storage_condition?: string;
    readonly code?: string | null;
    readonly is_active?: boolean;
  }): Promise<ApiResult<ApiPrepTemplate>> {
    return apiClient.put<ApiPrepTemplate>(
      "/api/v1/shelf-life/prep-templates",
      data,
      { errorPrefix: "Failed to save prep template" },
    );
  },

  /**
   * Lists active and historical shelf-life labels via GET
   * /api/v1/shelf-life/items.
   */
  async listShelfLifeLabels(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiShelfLifeLabel[]>> {
    const res = await apiClient.get<ApiShelfLifeCatalog>(
      "/api/v1/shelf-life/items",
      { params, errorPrefix: "Failed to list shelf-life labels" },
    );
    if (!res.ok) {
      return res;
    }
    return { ok: true, data: res.data.labels };
  },

  /** Opens a raw ingredient package and prints a secondary label (UC-038). */
  async openPackageLabel(data: {
    readonly branch_id?: string;
    readonly rule_id?: string;
    readonly ingredient_id: string;
    readonly batch_qty_label: string;
    readonly deduct_stock_qty: number;
    readonly staff_name: string;
  }): Promise<ApiResult<ApiShelfLifeLabel>> {
    let ruleId = data.rule_id;
    if (!ruleId) {
      const cat = await apiClient.get<ApiShelfLifeCatalog>(
        "/api/v1/shelf-life/items",
        { errorPrefix: "Failed to resolve shelf-life rule" },
      );
      if (cat.ok) {
        ruleId = cat.data.rules.find(
          (rule) => rule.ingredient_id === data.ingredient_id,
        )?.id;
      }
    }
    return apiClient.post<ApiShelfLifeLabel>(
      "/api/v1/shelf-life/labels",
      {
        branch_id: resolveShelfLifeBranchId(data.branch_id),
        label_type: "RAW_OPENED",
        rule_id: ruleId,
        batch_qty_label: data.batch_qty_label,
        deduct_stock_qty: data.deduct_stock_qty,
      },
      { errorPrefix: "Failed to create opened package label" },
    );
  },

  /** Records a semi-finished prep batch and prints a label (UC-038). */
  async createPrepBatchLabel(data: {
    readonly branch_id?: string;
    readonly template_id: string;
    readonly batch_qty_label: string;
    readonly deduct_stock_qty: number;
    readonly staff_name: string;
  }): Promise<ApiResult<ApiShelfLifeLabel>> {
    return apiClient.post<ApiShelfLifeLabel>(
      "/api/v1/shelf-life/labels",
      {
        branch_id: resolveShelfLifeBranchId(data.branch_id),
        label_type: "PREP_BATCH",
        prep_template_id: data.template_id,
        batch_qty_label: data.batch_qty_label,
        deduct_stock_qty: data.deduct_stock_qty,
      },
      { errorPrefix: "Failed to create prep batch label" },
    );
  },

  /** Reports an expired label for manager disposal approval (UC-038). */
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

  /** Approves disposal of a reported shelf-life batch (UC-038/UC-039). */
  async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<ApiResult<ApiShelfLifeLabel>> {
    void managerName;
    return apiClient.post<ApiShelfLifeLabel>(
      `/api/v1/shelf-life/labels/${labelId}/approve-disposal`,
      {},
      { errorPrefix: "Failed to approve label disposal" },
    );
  },

  /** Voids/cancels an erroneously printed label by Admin (UC-038). */
  async cancelLabel(labelId: string): Promise<ApiResult<void>> {
    return apiClient.delete(`/api/v1/shelf-life/labels/${labelId}`, {
      errorPrefix: "Failed to cancel shelf-life label",
    });
  },

  /** Lists physical waste disposal records (UC-039). */
  async listWasteDisposals(params?: {
    readonly branch_id?: string;
  }): Promise<ApiResult<readonly ApiWasteDisposal[]>> {
    return apiClient.get<readonly ApiWasteDisposal[]>(
      "/api/v1/waste-disposals",
      { params, errorPrefix: "Failed to list waste disposals" },
    );
  },

  /** Records physical stock waste/spoilage disposal (UC-039). */
  async recordWasteDisposal(data: {
    readonly branch_id: string;
    readonly ingredient_id: string;
    readonly quantity: number;
    readonly reason_category: string;
    readonly reason_detail?: string;
  }): Promise<ApiResult<ApiWasteDisposal>> {
    return apiClient.post<ApiWasteDisposal>("/api/v1/waste-disposals", data, {
      errorPrefix: "Failed to record waste disposal",
    });
  },
};
