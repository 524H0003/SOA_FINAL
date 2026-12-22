/**
 * Real Restaurant Service - Shelf-Life Labeling (UC-038), Waste Disposal
 * (UC-039), and Customer Reviews (UC-041).
 */

import { inventoryApi } from "../api/inventory";
import { inventoryOpsApi } from "../api/inventoryOps";
import { restaurantApi } from "../api/restaurant";
import type {
  CustomerReview,
  Ingredient,
  LabelTemplateConfig,
  OperationResult,
  PrepTemplate,
  ShelfLifeLabel,
  WasteDisposalRecord,
} from "./types";
import {
  convertApiIngredient,
  convertApiPrepTemplate,
  convertApiReview,
  convertApiShelfLifeLabel,
  convertApiWasteDisposal,
} from "./utils";

/** Food-safety shelf-life labeling, waste disposal, and dining review service. */
export class ShelfLifeService {
  /** Updates ingredient secondary shelf-life hours and primary expiry (UC-038). */
  public async updateIngredientShelfLifeRule(
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
    storageCondition?: string,
    extra?: {
      readonly isActive?: boolean;
      readonly specification?: string;
      readonly usageInstructions?: string;
      readonly imageUrl?: string;
    },
  ): Promise<OperationResult<Ingredient>> {
    const res = await inventoryOpsApi.updateShelfLifeRule(ingredientId, {
      opened_shelf_life_hours: openedShelfLifeHours,
      primary_expiry_date: primaryExpiryDate,
      storage_condition: storageCondition,
      is_active: extra?.isActive,
      specification: extra?.specification,
      usage_instructions: extra?.usageInstructions,
      image_url: extra?.imageUrl,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    const ingRes = await inventoryApi.getIngredient(ingredientId);
    if (!ingRes.ok) {
      return {
        ok: true,
        message: "Đã cập nhật quy chuẩn hạn sử dụng nguyên liệu.",
      };
    }
    return {
      ok: true,
      message: `Đã cập nhật quy chuẩn hạn dùng cho ${ingRes.data.name}.`,
      data: convertApiIngredient(ingRes.data),
    };
  }

  /** Saves thermal sticker print layout configuration (UC-038). */
  public async updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    const res = await inventoryOpsApi.updateLabelTemplateConfig({
      header_title: config.headerTitle,
      show_type_badge: config.showTypeBadge,
      show_started_at: config.showStartedAt,
      show_created_by: config.showCreatedBy,
      storage_note: config.storageNote,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã lưu cấu hình mẫu tem nhiệt thành công.",
      data: config,
    };
  }

  /** Creates or updates a semi-finished prep batch template (UC-038). */
  public async upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId?: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
    readonly storageCondition?: string;
    readonly code?: string;
    readonly isActive?: boolean;
  }): Promise<OperationResult<PrepTemplate>> {
    const res = await inventoryOpsApi.createPrepTemplate({
      template_id: payload.id,
      code: payload.code?.trim() || null,
      name: payload.name.trim(),
      source_ingredient_id: payload.sourceIngredientId || null,
      unit: payload.unit.trim(),
      prep_shelf_life_hours: payload.prepShelfLifeHours,
      storage_condition: payload.storageCondition?.trim() || "0–5°C",
      is_active: payload.isActive ?? true,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã lưu mẫu sơ chế ${res.data.name}.`,
      data: convertApiPrepTemplate(res.data),
    };
  }

  /** Opens a raw package and prints a secondary shelf-life label (UC-038). */
  public async openIngredientPackage(
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    const res = await inventoryOpsApi.openPackageLabel({
      ingredient_id: ingredientId,
      batch_qty_label: batchQtyLabel,
      deduct_stock_qty: deductStockQty,
      staff_name: staffName,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo tem khui gói cho ${res.data.item_name}.`,
      data: convertApiShelfLifeLabel(res.data),
    };
  }

  /** Records a semi-finished prep batch and prints a label (UC-038). */
  public async createPrepBatchLabel(
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    const res = await inventoryOpsApi.createPrepBatchLabel({
      template_id: templateId,
      batch_qty_label: batchQtyLabel,
      deduct_stock_qty: deductStockQty,
      staff_name: staffName,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo tem lô sơ chế ${res.data.item_name}.`,
      data: convertApiShelfLifeLabel(res.data),
    };
  }

  /** Reports an expired label for manager disposal approval (UC-038). */
  public async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    const res = await inventoryOpsApi.reportLabelForDisposal(
      labelId,
      disposalNote,
    );
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã gửi yêu cầu duyệt hủy lô quá hạn tới Quản lý.",
      data: convertApiShelfLifeLabel(res.data),
    };
  }

  /** Approves disposal of a reported shelf-life batch (UC-038/UC-039). */
  public async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    const res = await inventoryOpsApi.approveLabelDisposal(
      labelId,
      managerName,
    );
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã duyệt hủy tem Date thành công (không trừ tồn kho vật lý).",
      data: convertApiShelfLifeLabel(res.data),
    };
  }

  /** Records physical stock waste/spoilage disposal (UC-039). */
  public async recordWasteDisposal(payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }): Promise<OperationResult<WasteDisposalRecord>> {
    const res = await inventoryOpsApi.recordWasteDisposal({
      branch_id: payload.branchId,
      ingredient_id: payload.ingredientId,
      quantity: payload.quantity,
      reason_category: payload.reasonCategory,
      reason_detail: payload.reasonDetail.trim() || undefined,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã ghi nhận phiếu hủy nguyên liệu và trừ tồn kho.",
      data: convertApiWasteDisposal(res.data),
    };
  }

  /** Submits a customer dining review (UC-041). */
  public async submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly customerName?: string;
    readonly customerPhone?: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    const res = await restaurantApi.createReview({
      branch_id: payload.branchId,
      table_number: payload.tableNumber,
      customer_name: payload.customerName?.trim() || undefined,
      customer_phone: payload.customerPhone?.trim() || undefined,
      rating: payload.rating,
      topic: payload.topic,
      comment: payload.comment,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Cảm ơn bạn đã gửi đánh giá trải nghiệm dùng bữa!",
      data: convertApiReview(res.data),
    };
  }

  /** Cancels an erroneously printed label by Admin (UC-038). */
  public async cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    void adminName;
    const res = await inventoryOpsApi.cancelLabel(labelId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã hủy tem in sai thành công.",
    };
  }
}
