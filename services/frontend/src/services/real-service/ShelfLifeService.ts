/**
 * Real Restaurant Service - Shelf Life & Waste Management. Methods for managing
 * shelf-life labels, prep templates, and waste disposal.
 */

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

/** Provides ShelfLifeService operations. */
export class ShelfLifeService {
  /** Admin/HTTT updates standard post-open hours & optional primary expiry date. */
  public async updateIngredientShelfLifeRule(
    _ingredientId: string,
    _openedShelfLifeHours: number,
    _primaryExpiryDate?: string,
  ): Promise<OperationResult<Ingredient>> {
    return unsupported("cập nhật quy định hạn sử dụng nguyên liệu");
  }

  /** Admin/HTTT updates the thermal shelf-life label layout configuration. */
  public async updateLabelTemplateConfig(
    _config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    return unsupported("cập nhật cấu hình mẫu nhãn hạn sử dụng");
  }

  /** Admin/HTTT creates or updates a standardized semi-finished prep template. */
  public async upsertPrepTemplate(_payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }): Promise<OperationResult<PrepTemplate>> {
    return unsupported("lưu mẫu chế biến sơ chế");
  }

  /**
   * Kitchen opens a raw ingredient package and prints a secondary shelf-life
   * label.
   */
  public async openIngredientPackage(
    _ingredientId: string,
    _batchQtyLabel: string,
    _deductStockQty: number,
    _staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return unsupported("mở gói nguyên liệu và in nhãn hạn sử dụng");
  }

  /** Kitchen records a semi-finished prep batch. */
  public async createPrepBatchLabel(
    _templateId: string,
    _batchQtyLabel: string,
    _deductStockQty: number,
    _staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return unsupported("ghi nhận lô sơ chế và in nhãn");
  }

  /** Kitchen isolates expired/damaged batch and reports it for Manager approval. */
  public async reportLabelForDisposal(
    _labelId: string,
    _disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return unsupported("báo cáo lô hết hạn cần hủy");
  }

  /** Manager or Admin disposes an expired/damaged shelf-life batch. */
  public async approveLabelDisposal(
    _labelId: string,
    _managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return unsupported("phê duyệt hủy lô hết hạn");
  }

  /** Records physical stock waste/spoilage. */
  public async recordWasteDisposal(_payload: {
    readonly branchId: string;
    readonly ingredientId: string;
    readonly quantity: number;
    readonly reasonCategory: string;
    readonly reasonDetail: string;
    readonly staffName: string;
  }): Promise<OperationResult<WasteDisposalRecord>> {
    return unsupported("ghi nhận hao hụt nguyên liệu");
  }

  /** Submits a customer dining rating and comment. */
  public async submitCustomerReview(_payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    return unsupported("gửi đánh giá của khách hàng");
  }

  /** Admin/HTTT cancels an erroneously printed active shelf-life label. */
  public async cancelShelfLifeLabelByAdmin(
    _labelId: string,
    _adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    return unsupported("hủy nhãn hạn sử dụng đã in");
  }
}
