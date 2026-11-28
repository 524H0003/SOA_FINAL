/**
 * Real Restaurant Service - Inventory Management. Methods for managing
 * ingredients, warehouses, suppliers, purchase orders, and stocktakes.
 */

import { inventoryApi } from "../api";
import type {
  Ingredient,
  OperationResult,
  PurchaseOrder,
  StocktakeRecord,
  Supplier,
  Warehouse,
} from "@/src/types/restaurant";
import type {
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderPayload,
  UpdateIngredientPricePayload,
} from "./types";
import {
  convertApiIngredientToFrontend,
  convertApiStocktakeToFrontend,
  convertApiWarehouseToFrontend,
} from "./utils";

/** Returns a visible failure for capabilities the backend does not expose. */
function unsupported(capability: string): OperationResult<never> {
  return {
    ok: false,
    message: `Chức năng ${capability} chưa được triển khai trên máy chủ.`,
  };
}

/** Provides InventoryService operations. */
export class InventoryService {
  /** Adds a new inventory ingredient or warehouse batch intake. */
  public async receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): Promise<OperationResult<null>> {
    try {
      // Get ingredient to find warehouse
      const ingredientResult = await inventoryApi.getIngredient(ingredientId);
      if (!ingredientResult.ok) {
        return {
          ok: false,
          message: ingredientResult.error?.message || "Ingredient not found",
        };
      }
      const ingredient = ingredientResult.data;

      // Create stock receipt
      const result = await inventoryApi.createStockReceipt({
        warehouse_id: ingredient.warehouse_id,
        supplier_name: "Nhập kho trực tiếp",
        receipt_date: new Date().toISOString().slice(0, 10),
        total_amount: 0,
        notes: `Nhập ${addedQuantity} ${ingredient.unit} cho ${ingredient.name}`,
      });
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to create stock receipt",
        };
      }

      // Update inventory quantity
      const inventoryResult = await inventoryApi.listInventory({
        ingredient_id: ingredientId,
        warehouse_id: ingredient.warehouse_id,
      });
      if (inventoryResult.ok && inventoryResult.data.items.length > 0) {
        const inv = inventoryResult.data.items[0];
        await inventoryApi.updateInventory(inv.id, {
          quantity: inv.quantity + addedQuantity,
        });
      }

      return {
        ok: true,
        message: `Đã nhập ${addedQuantity} ${ingredient.unit} ${ingredient.name}.`,
      };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi nhập kho: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Adjusts an ingredient's standard unit cost. */
  public async updateIngredientPrice(
    payload: UpdateIngredientPricePayload,
  ): Promise<OperationResult<null>> {
    try {
      const result = await inventoryApi.updateIngredient(
        payload.ingredientId,
        {
          cost_per_unit: payload.newUnitCost,
        },
      );
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to update ingredient price",
        };
      }
      return { ok: true, message: `Đã cập nhật giá thành "${payload.ingredientId}".` };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi cập nhật giá: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Adds a brand new inventory ingredient. */
  public async addIngredient(
    payload: AddIngredientPayload,
  ): Promise<OperationResult<Ingredient>> {
    try {
      const result = await inventoryApi.createIngredient({
        warehouse_id: payload.warehouseId,
        name: payload.name.trim(),
        category: payload.category?.trim() || "Khác",
        unit: payload.unit.trim() || "KG",
        min_stock_level: Math.max(0, payload.minThreshold),
        max_stock_level: Math.max(0, payload.minThreshold) * 10,
        cost_per_unit: 0,
      });
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to add ingredient",
        };
      }
      const frontendIngredient = convertApiIngredientToFrontend(result.data);
      return {
        ok: true,
        message: `Đã thêm nguyên liệu "${payload.name}".`,
        data: frontendIngredient,
      };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi thêm nguyên liệu: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Adds a storage warehouse. */
  public async addWarehouse(
    branchId: string,
    name: string,
    storageType: string,
  ): Promise<OperationResult<Warehouse>> {
    try {
      const result = await inventoryApi.createWarehouse({
        branch_id: branchId,
        name: name.trim(),
        address: storageType.trim() || "Kho tổng hợp",
      });
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to add warehouse",
        };
      }
      const frontendWarehouse = convertApiWarehouseToFrontend(result.data);
      return {
        ok: true,
        message: `Đã thêm kho "${result.data.name}".`,
        data: frontendWarehouse,
      };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi thêm kho: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /** Registers a new signed supplier. */
  public async addSupplier(
    _payload: AddSupplierPayload,
  ): Promise<OperationResult<Supplier>> {
    return unsupported("thêm nhà cung cấp");
  }

  /** Creates a new supplier purchase order. */
  public async createPurchaseOrder(
    _payload: CreatePurchaseOrderPayload,
  ): Promise<OperationResult<PurchaseOrder>> {
    return unsupported("tạo đơn đặt hàng nhà cung cấp");
  }

  /**
   * Records actual hand-counted delivery quantities on a PENDING purchase
   * order.
   */
  public async receivePurchaseOrder(
    _poId: string,
    _receivedMap: ReadonlyMap<string, number>,
    _expiryDatesMap?: ReadonlyMap<string, string>,
  ): Promise<OperationResult<PurchaseOrder>> {
    return unsupported("nhập hàng đơn đặt hàng");
  }

  /** Cancels an active PENDING supplier purchase order. */
  public async cancelPurchaseOrder(
    _poId: string,
  ): Promise<OperationResult<null>> {
    return unsupported("hủy đơn đặt hàng nhà cung cấp");
  }

  /** Finalizes end-of-day stocktake. */
  public async finalizeEndOfDayStocktake(
    _countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ): Promise<OperationResult<StocktakeRecord | null>> {
    try {
      const activeBranchId =
        branchId || localStorage.getItem("activeBranchId") || "";
      const result = await inventoryApi.createStocktake({
        warehouse_id: activeBranchId, // API expects warehouse_id
        stocktake_date: new Date().toISOString().slice(0, 10),
        notes: closedBy?.trim() || "Quản lý chi nhánh",
      });
      if (!result.ok) {
        return {
          ok: false,
          message: result.error?.message || "Failed to finalize stocktake",
        };
      }
      const frontendStocktake = convertApiStocktakeToFrontend(result.data);
      return {
        ok: true,
        message: `Đã chốt & lưu báo cáo kiểm kê ${result.data.id}!`,
        data: frontendStocktake,
      };
    } catch (error) {
      return {
        ok: false,
        message: `Lỗi chốt kiểm kê: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }
}
