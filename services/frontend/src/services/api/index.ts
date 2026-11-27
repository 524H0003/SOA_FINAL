/**
 * Unified API exports. Re-exports all service-specific API modules and the base
 * client.
 */

export {
  apiClient,
  type ApiClient,
  type ApiResult,
  type ApiError,
  type RequestOptions,
  type WebSocketMessage,
  type WebSocketHandlers,
} from "./client";

export {
  authApi,
  adminApi,
  type LoginRequest,
  type RegisterRequest,
  type TokenResponse,
  type CurrentUserResponse,
  type UpdateProfileRequest,
} from "./auth";

export {
  restaurantApi,
  type Restaurant,
  type CreateRestaurantRequest,
  type UpdateRestaurantRequest,
  type Branch,
  type CreateBranchRequest,
  type UpdateBranchRequest,
  type Category,
  type CreateCategoryRequest,
  type UpdateCategoryRequest,
  type MenuItem,
  type CreateMenuItemRequest,
  type UpdateMenuItemRequest,
  type Table,
  type CreateTableRequest,
  type UpdateTableRequest,
  type TableSession,
  type CreateTableSessionRequest,
  type UpdateTableSessionRequest,
} from "./restaurant";

export {
  orderApi,
  type Order,
  type CreateOrderRequest,
  type UpdateOrderStatusRequest,
  type OrderItem,
  type CreateOrderItemRequest,
  type UpdateOrderItemRequest,
} from "./order";

export {
  inventoryApi,
  type Warehouse,
  type CreateWarehouseRequest,
  type UpdateWarehouseRequest,
  type Ingredient,
  type CreateIngredientRequest,
  type UpdateIngredientRequest,
  type Inventory,
  type CreateInventoryRequest,
  type UpdateInventoryRequest,
  type Recipe,
  type CreateRecipeRequest,
  type UpdateRecipeRequest,
  type StockReceipt,
  type CreateStockReceiptRequest,
  type UpdateStockReceiptRequest,
  type StockIssue,
  type CreateStockIssueRequest,
  type UpdateStockIssueRequest,
  type Stocktake,
  type CreateStocktakeRequest,
  type UpdateStocktakeRequest,
  type StockAdjustment,
  type CreateStockAdjustmentRequest,
  type InventoryLedgerEntry,
  type Hold,
  type CreateHoldRequest,
  type UpdateHoldRequest,
} from "./inventory";

export {
  paymentApi,
  type Payment,
  type CreatePaymentRequest,
  type UpdatePaymentRequest,
} from "./payment";

export {
  promotionApi,
  type Promotion,
  type CreatePromotionRequest,
  type UpdatePromotionRequest,
  type ApplyPromotionRequest,
  type ConfirmVoucherHoldRequest,
  type ConsumeVoucherHoldRequest,
  type ReleaseVoucherHoldRequest,
  type PromotionReportRequest,
  type Campaign,
  type CreateCampaignRequest,
  type UpdateCampaignRequest,
  type Voucher,
  type CreateVoucherRequest,
  type UpdateVoucherRequest,
  type VoucherHold,
  type CreateVoucherHoldRequest,
  type UpdateVoucherHoldRequest,
} from "./promotion";
