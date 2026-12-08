/**
 * Real Restaurant Service - Inventory, Procurement, Pricing & Stocktake
 * Operations backed by Phase 3 `inventory-service`.
 */

import { inventoryApi } from "../api/inventory";
import { inventoryOpsApi } from "../api/inventoryOps";
import type {
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  Ingredient,
  OperationResult,
  PurchaseOrder,
  StocktakeRecord,
  Supplier,
  Warehouse,
} from "./types";
import {
  convertApiIngredient,
  convertApiPurchaseOrder,
  convertApiStocktake,
  convertApiSupplier,
  convertApiWarehouse,
} from "./utils";

/** Inventory stock, warehouse, pricing, supplier, PO, and stocktake service. */
export class InventoryService {
  /** Posts a direct stock receipt batch for an ingredient (UC-021). */
  public async receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): Promise<OperationResult<null>> {
    const stockRes = await inventoryApi.listStock();
    let warehouseId = stockRes.ok
      ? stockRes.data.find((s) => s.ingredient_id === ingredientId)
          ?.warehouse_id
      : undefined;
    if (!warehouseId) {
      const whRes = await inventoryApi.listWarehouses();
      warehouseId = whRes.ok ? whRes.data[0]?.id : undefined;
    }
    if (!warehouseId) {
      return { ok: false, message: "Chưa có kho nào khả dụng để nhập hàng." };
    }
    const res = await inventoryApi.createStockReceipt({
      warehouse_id: warehouseId,
      notes: "Nhập bổ sung trực tiếp tại kho",
      items: [{ ingredient_id: ingredientId, quantity: addedQuantity }],
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã nhập kho thêm ${addedQuantity} đơn vị thành công.`,
      data: null,
    };
  }

  /** Creates a new catalog ingredient with optional opening stock (UC-018). */
  public async addIngredient(
    payload: AddIngredientPayload,
  ): Promise<OperationResult<Ingredient>> {
    const whRes = await inventoryApi.listWarehouses();
    const matchedWh = whRes.ok
      ? whRes.data.find((w) => w.id === payload.warehouseId)
      : undefined;
    const branchId =
      matchedWh?.branch_id ??
      (typeof window !== "undefined"
        ? (window.localStorage.getItem("activeBranchId") ?? "")
        : "");

    const res = await inventoryApi.createIngredient({
      branch_id: branchId,
      sku: payload.sku?.trim() || undefined,
      name: payload.name.trim(),
      category: payload.category?.trim() || "Tổng hợp",
      unit: payload.unit.trim(),
      min_threshold: payload.minThreshold,
      initial_quantity: payload.physical,
      primary_expiry_date: payload.primaryExpiryDate,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã thêm nguyên liệu ${res.data.name}.`,
      data: convertApiIngredient(res.data, {
        ingredient_id: res.data.id,
        warehouse_id: payload.warehouseId,
        physical_qty: payload.physical,
        reserved_qty: 0,
        available_qty: payload.physical,
      }),
    };
  }

  /** Updates ingredient unit cost with price history (UC-037). */
  public async updateIngredientPrice(
    ingredientId: string,
    unitCost: number,
  ): Promise<OperationResult<Ingredient>> {
    const res = await inventoryApi.updateIngredientPrice(
      ingredientId,
      unitCost,
    );
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã cập nhật đơn giá vốn mới cho ${res.data.name}.`,
      data: convertApiIngredient(res.data),
    };
  }

  /** Adds a new warehouse location to a branch (MAIN or ZONE). */
  public async addWarehouse(
    branchId: string,
    name: string,
    warehouseType: "MAIN" | "ZONE" = "MAIN",
    parentWarehouseId: string | null = null,
    isDefault: boolean = false,
  ): Promise<OperationResult<Warehouse>> {
    const res = await inventoryApi.createWarehouse({
      branch_id: branchId,
      name: name.trim(),
      warehouse_type: warehouseType,
      parent_warehouse_id: parentWarehouseId,
      is_default: isDefault,
      storage_type: warehouseType === "ZONE" ? "Khu vực chế biến" : "Kho tổng",
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo kho ${res.data.name}.`,
      data: convertApiWarehouse(res.data),
    };
  }

  /** Soft-deletes a warehouse when no stock or active children exist. */
  public async deleteWarehouse(
    warehouseId: string,
  ): Promise<OperationResult<null>> {
    const res = await inventoryApi.deleteWarehouse(warehouseId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã xóa kho thành công.", data: null };
  }

  /** Registers a new signed food & beverage supplier (UC-042). */
  public async addSupplier(
    payload: AddSupplierPayload & {
      readonly isPrimary?: boolean;
      readonly backupSupplierIds?: readonly string[];
    },
  ): Promise<OperationResult<Supplier>> {
    const res = await inventoryOpsApi.createSupplier({
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      category: payload.category.trim(),
      contract_code: payload.contractCode.trim(),
      is_primary: payload.isPrimary,
      backup_supplier_ids: payload.backupSupplierIds,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã thêm nhà cung cấp ${res.data.name}.`,
      data: convertApiSupplier(res.data),
    };
  }

  /**
   * Updates supplier configuration (primary/backups/active) under
   * SUPPLIER_MANAGE.
   */
  public async updateSupplier(
    supplierId: string,
    payload: {
      readonly name?: string;
      readonly phone?: string;
      readonly category?: string;
      readonly isActive?: boolean;
      readonly isPrimary?: boolean;
      readonly backupSupplierIds?: readonly string[];
    },
  ): Promise<OperationResult<Supplier>> {
    const res = await inventoryOpsApi.updateSupplier(supplierId, {
      name: payload.name,
      phone: payload.phone,
      category: payload.category,
      is_active: payload.isActive,
      is_primary: payload.isPrimary,
      backup_supplier_ids: payload.backupSupplierIds,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã cập nhật nhà cung cấp ${res.data.name}.`,
      data: convertApiSupplier(res.data),
    };
  }

  /** Lists SKU mappings for a supplier. */
  public async listSupplierSkus(supplierId: string) {
    return inventoryOpsApi.listSupplierSkus(supplierId);
  }

  /** Binds an external supplier SKU to an internal ingredient_id. */
  public async upsertSupplierSku(
    supplierId: string,
    payload: {
      readonly ingredientId: string;
      readonly supplierSku: string;
      readonly supplierItemName?: string;
    },
  ): Promise<OperationResult<null>> {
    const res = await inventoryOpsApi.upsertSupplierSku(supplierId, {
      ingredient_id: payload.ingredientId,
      supplier_sku: payload.supplierSku.trim(),
      supplier_item_name: payload.supplierItemName?.trim() || null,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã lưu ánh xạ mã SKU nhà cung cấp.",
      data: null,
    };
  }

  /** Creates a supplier purchase order (UC-042). */
  public async createPurchaseOrder(
    payload: CreatePurchaseOrderPayload,
  ): Promise<OperationResult<PurchaseOrder>> {
    const ingRes = await inventoryApi.listIngredients();
    const unitByIngredient = new Map<string, string>(
      ingRes.ok ? ingRes.data.map((ing) => [ing.id, ing.unit]) : [],
    );
    const res = await inventoryOpsApi.createPurchaseOrder({
      branch_id: payload.branchId,
      supplier_id: payload.supplierId,
      order_date: payload.orderDate || undefined,
      expected_date: payload.expectedDate || undefined,
      order_note: payload.note.trim() || undefined,
      lines: payload.lines.map((line) => ({
        ingredient_id: line.ingredientId,
        supplier_sku: line.supplierSku?.trim() || undefined,
        supplier_item_name: line.supplierItemName?.trim() || undefined,
        unit: unitByIngredient.get(line.ingredientId) ?? "kg",
        ordered_qty: line.orderedQty,
        unit_cost: line.unitCost,
      })),
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã tạo đơn đặt hàng nhà cung cấp (PO).",
      data: convertApiPurchaseOrder(res.data),
    };
  }

  /** Posts hand-counted purchase order goods into warehouse stock (UC-042). */
  public async receivePurchaseOrder(
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ): Promise<OperationResult<PurchaseOrder>> {
    const now = new Date();
    const todayYmd = now.toISOString().slice(0, 10);
    const defaultExpiry = new Date(now.getTime() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const documentNo = `RCV-${poId.slice(0, 8).toUpperCase()}-${String(Date.now()).slice(-4)}`;
    const lines = Array.from(receivedMap.entries()).map(([id, qty]) => ({
      ingredient_id: id,
      received_qty: qty,
      lot_no: `LOT-${todayYmd}`,
      expiry_date: expiryDatesMap?.get(id) || defaultExpiry,
    }));
    const res = await inventoryOpsApi.receivePurchaseOrder(poId, {
      document_no: documentNo,
      lines,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã xác nhận kiểm đếm và nhập kho đơn PO.",
      data: convertApiPurchaseOrder(res.data),
    };
  }

  /** Cancels a pending purchase order (UC-042). */
  public async cancelPurchaseOrder(
    poId: string,
  ): Promise<OperationResult<null>> {
    const res = await inventoryOpsApi.cancelPurchaseOrder(poId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã hủy đơn đặt hàng (PO).", data: null };
  }

  /** Creates and finalizes an end-of-day stocktake session (UC-024). */
  public async finalizeEndOfDayStocktake(
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ): Promise<OperationResult<StocktakeRecord | null>> {
    if (countedMap.size === 0) {
      return {
        ok: false,
        message: "Nhập số đếm thực tế trước khi bắt đầu chốt kiểm kê.",
      };
    }
    if (!branchId) {
      return {
        ok: false,
        message: "Không tìm thấy chi nhánh để chốt kiểm kê.",
      };
    }

    const createRes = await inventoryApi.createStocktake({
      branch_id: branchId,
      summary: closedBy
        ? `Kiểm kê chốt ca bởi ${closedBy}`
        : "Kiểm kê cuối ngày",
    });
    if (!createRes.ok) {
      return { ok: false, message: createRes.error.message };
    }

    const countsRes = await inventoryApi.recordStocktakeCounts(
      createRes.data.id,
      {
        counts: Array.from(countedMap.entries()).map(([ingredientId, qty]) => ({
          ingredient_id: ingredientId,
          counted_quantity: qty,
        })),
      },
    );
    if (!countsRes.ok) {
      return { ok: false, message: countsRes.error.message };
    }

    const closeRes = await inventoryApi.closeStocktake(createRes.data.id, {
      summary: closedBy
        ? `Kiểm kê chốt ca bởi ${closedBy}`
        : "Kiểm kê cuối ngày",
    });
    if (!closeRes.ok) {
      return { ok: false, message: closeRes.error.message };
    }
    return {
      ok: true,
      message: `Đã chốt kiểm kê cuối ngày (${countedMap.size} nguyên liệu).`,
      data: {
        ...convertApiStocktake(closeRes.data, branchId),
        closedBy: closedBy ?? "Quản lý chi nhánh",
      },
    };
  }
}
