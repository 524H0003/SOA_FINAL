/**
 * Real Restaurant Service - Shelf Life & Waste Management.
 * Methods for managing shelf-life labels, prep templates, and waste disposal.
 */

import { MockRestaurantService } from "../MockRestaurantService";
import type {
  CustomerReview,
  Ingredient,
  LabelTemplateConfig,
  OperationResult,
  PrepTemplate,
  ShelfLifeLabel,
  WasteDisposalRecord,
} from "@/src/types/restaurant";

/** Returns a visible failure for capabilities the backend does not expose. */
function unsupported(capability: string): OperationResult<never> {
  return {
    ok: false,
    message: `Chức năng ${capability} chưa được triển khai trên máy chủ.`,
  };
}

export class ShelfLifeService {
  private useMockFallback: () => boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: () => boolean,
    getMockService: () => MockRestaurantService,
  ) {
    this.useMockFallback = useMockFallback;
    this.getMockService = getMockService;
  }

  /** Admin/HTTT updates standard post-open hours & optional primary expiry date. */
  public async updateIngredientShelfLifeRule(
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
  ): Promise<OperationResult<Ingredient>> {
    if (this.useMockFallback()) {
      return this.getMockService().updateIngredientShelfLifeRule(ingredientId, openedShelfLifeHours, primaryExpiryDate);
    }

    return unsupported("cập nhật quy định hạn sử dụng nguyên liệu");
  }

  /** Admin/HTTT updates the thermal shelf-life label layout configuration. */
  public async updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    if (this.useMockFallback()) {
      return this.getMockService().updateLabelTemplateConfig(config);
    }

    return unsupported("cập nhật cấu hình mẫu nhãn hạn sử dụng");
  }

  /** Admin/HTTT creates or updates a standardized semi-finished prep template. */
  public async upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }): Promise<OperationResult<PrepTemplate>> {
    if (this.useMockFallback()) {
      return this.getMockService().upsertPrepTemplate(payload);
    }

    return unsupported("lưu mẫu chế biến sơ chế");
  }

  /** Kitchen opens a raw ingredient package and prints a secondary shelf-life label. */
  public async openIngredientPackage(
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback()) {
      return this.getMockService().openIngredientPackage(ingredientId, batchQtyLabel, deductStockQty, staffName);
    }

    return unsupported("mở gói nguyên liệu và in nhãn hạn sử dụng");
  }

  /** Kitchen records a semi-finished prep batch. */
  public async createPrepBatchLabel(
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback()) {
      return this.getMockService().createPrepBatchLabel(templateId, batchQtyLabel, deductStockQty, staffName);
    }

    return unsupported("ghi nhận lô sơ chế và in nhãn");
  }

  /** Kitchen isolates expired/damaged batch and reports it for Manager approval. */
  public async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback()) {
      return this.getMockService().reportLabelForDisposal(labelId, disposalNote);
    }

    return unsupported("báo cáo lô hết hạn cần hủy");
  }

  /** Manager or Admin disposes an expired/damaged shelf-life batch. */
  public async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback()) {
      return this.getMockService().approveLabelDisposal(labelId, managerName);
    }

    return unsupported("phê duyệt hủy lô hết hạn");
  }

  /** Records physical stock waste/spoilage. */
  public async recordWasteDisposal(payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }): Promise<OperationResult<WasteDisposalRecord>> {
    if (this.useMockFallback()) {
      return this.getMockService().recordWasteDisposal(payload);
    }

    return unsupported("ghi nhận hao hụt nguyên liệu");
  }

  /** Submits a customer dining rating and comment. */
  public async submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    if (this.useMockFallback()) {
      return this.getMockService().submitCustomerReview(payload);
    }

    return unsupported("gửi đánh giá của khách hàng");
  }

  /** Admin/HTTT cancels an erroneously printed active shelf-life label. */
  public async cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback()) {
      return this.getMockService().cancelShelfLifeLabelByAdmin(labelId, adminName);
    }

    return unsupported("hủy nhãn hạn sử dụng đã in");
  }
}