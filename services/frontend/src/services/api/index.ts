/** Barrel export for all microservice HTTP API adapters. */

export { apiClient, ApiClient } from "./client";
export type { ApiError, ApiResult, RequestOptions } from "./client";

export { authApi, adminApi } from "./auth";
export type {
  AdminAssignRoleRequest,
  AdminCreateUserRequest,
  AdminUpdateRoleRequest,
  AdminUpdateUserRequest,
  ApiPermissionEntry,
  ApiRoleResponse,
  ApiUserProfile,
  LoginRequest,
  SessionStatusResponse,
  VerifiedSessionClaims,
} from "./auth";

export { restaurantApi } from "./restaurant";
export type {
  ApiBranch,
  ApiCustomerReview,
  ApiMenuItem,
  ApiMenuItemModifier,
  ApiServiceCall,
  ApiTable,
  ApiTableSession,
} from "./restaurant";

export { orderApi } from "./order";
export type { ApiOrder, ApiOrderItem } from "./order";

export { inventoryApi } from "./inventory";
export type {
  ApiIngredient,
  ApiRecipe,
  ApiStockBalance,
  ApiStocktake,
  ApiWarehouse,
} from "./inventory";

export { inventoryOpsApi } from "./inventoryOps";
export type {
  ApiPrepTemplate,
  ApiPurchaseOrder,
  ApiShelfLifeLabel,
  ApiSupplier,
  ApiWasteDisposal,
} from "./inventoryOps";

export { paymentApi } from "./payment";
export type {
  ApiPaymentAttempt,
  ApiPaymentResult,
  ApiSessionSettlement,
  ApiTipPool,
} from "./payment";

export { promotionApi } from "./promotion";
export type {
  ApiCampaign,
  ApiDailyMatrixRow,
  ApiRevenueCostMatrix,
} from "./promotion";
