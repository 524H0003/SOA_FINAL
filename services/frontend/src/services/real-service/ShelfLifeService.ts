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

export class ShelfLifeService {
  private useMockFallback: boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: boolean,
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
    if (this.useMockFallback) {
      return this.getMockService().updateIngredientShelfLifeRule(ingredientId, openedShelfLifeHours, primaryExpiryDate);
    }

    // No API endpoint for updateIngredient with openedShelfLifeHours - fall back to mock
    return this.getMockService().updateIngredientShelfLifeRule(ingredientId, openedShelfLifeHours, primaryExpiryDate);
  }

  /** Admin/HTTT updates the thermal shelf-life label layout configuration. */
  public async updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): Promise<OperationResult<LabelTemplateConfig>> {
    if (this.useMockFallback) {
      return this.getMockService().updateLabelTemplateConfig(config);
    }

    // No API endpoint for updateLabelTemplateConfig - fall back to mock
    return this.getMockService().updateLabelTemplateConfig(config);
  }

  /** Admin/HTTT creates or updates a standardized semi-finished prep template. */
  public async upsertPrepTemplate(payload: {
    readonly id?: string;
    readonly name: string;
    readonly sourceIngredientId: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
  }): Promise<OperationResult<PrepTemplate>> {
    if (this.useMockFallback) {
      return this.getMockService().upsertPrepTemplate(payload);
    }

    // No API endpoint for createPrepTemplate/updatePrepTemplate - fall back to mock
    return this.getMockService().upsertPrepTemplate(payload);
  }

  /** Kitchen opens a raw ingredient package and prints a secondary shelf-life label. */
  public async openIngredientPackage(
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback) {
      return this.getMockService().openIngredientPackage(ingredientId, batchQtyLabel, deductStockQty, staffName);
    }

    // No API endpoint for openIngredientPackage - fall back to mock
    return this.getMockService().openIngredientPackage(ingredientId, batchQtyLabel, deductStockQty, staffName);
  }

  /** Kitchen records a semi-finished prep batch. */
  public async createPrepBatchLabel(
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback) {
      return this.getMockService().createPrepBatchLabel(templateId, batchQtyLabel, deductStockQty, staffName);
    }

    // No API endpoint for createPrepBatch - fall back to mock
    return this.getMockService().createPrepBatchLabel(templateId, batchQtyLabel, deductStockQty, staffName);
  }

  /** Kitchen isolates expired/damaged batch and reports it for Manager approval. */
  public async reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback) {
      return this.getMockService().reportLabelForDisposal(labelId, disposalNote);
    }

    // No API endpoint for reportLabelForDisposal - fall back to mock
    return this.getMockService().reportLabelForDisposal(labelId, disposalNote);
  }

  /** Manager or Admin disposes an expired/damaged shelf-life batch. */
  public async approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback) {
      return this.getMockService().approveLabelDisposal(labelId, managerName);
    }

    // No API endpoint for approveLabelDisposal - fall back to mock
    return this.getMockService().approveLabelDisposal(labelId, managerName);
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
    if (this.useMockFallback) {
      return this.getMockService().recordWasteDisposal(payload);
    }

    // No API endpoint for recordWasteDisposal - fall back to mock
    return this.getMockService().recordWasteDisposal(payload);
  }

  /** Submits a customer dining rating and comment. */
  public async submitCustomerReview(payload: {
    readonly branchId: string;
    readonly tableNumber: string;
    readonly rating: number;
    readonly topic: string;
    readonly comment: string;
  }): Promise<OperationResult<CustomerReview>> {
    if (this.useMockFallback) {
      return this.getMockService().submitCustomerReview(payload);
    }

    // No API endpoint for submitCustomerReview - fall back to mock
    return this.getMockService().submitCustomerReview(payload);
  }

  /** Admin/HTTT cancels an erroneously printed active shelf-life label. */
  public async cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): Promise<OperationResult<ShelfLifeLabel>> {
    if (this.useMockFallback) {
      return this.getMockService().cancelShelfLifeLabelByAdmin(labelId, adminName);
    }

    // No API endpoint for cancelShelfLifeLabel - fall back to mock
    return this.getMockService().cancelShelfLifeLabelByAdmin(labelId, adminName);
  }
}