import { createSeedState } from "@/src/services/seedData";
import type { RestaurantState } from "@/src/types/restaurant";
import * as invOps from "./mock/inventoryOps";
import * as menuOps from "./mock/menuBranchOps";
import * as orderOps from "./mock/orderCoreOps";
import * as payOps from "./mock/paymentAndCallOps";
import * as procOps from "./mock/procurementOps";
import * as promoOps from "./mock/promoUserOps";
import * as shelfOps from "./mock/shelfLifeOps";
import {
  prependActivityEntry,
  readPersistedState,
  writePersistedState,
} from "./mock/storage";
import * as tableOps from "./mock/tableOps";
import type { ServiceContext } from "./mock/types";

export { computeAvailableStock } from "./mock/types";
export type {
  AddIngredientPayload,
  AddSupplierPayload,
  CreatePurchaseOrderLineInput,
  CreatePurchaseOrderPayload,
  CreateUserPayload,
  CreateVoucherPayload,
  PlaceOrderParams,
  ResolvedQrSession,
  UpsertMenuItemPayload,
  VoucherEvalResult,
} from "./mock/types";

/** Binds a service operation to the shared context. */
type BoundOp<F> = F extends (ctx: ServiceContext, ...args: infer A) => infer R
  ? (...args: A) => R
  : never;

/**
 * Stateful OOP service encapsulating business logic, BOM inventory holds,
 * multi-round QR ordering, kitchen progression, payments, and RBAC updates.
 */
export class MockRestaurantService {
  private readonly ctx: ServiceContext = {
    getState: () => this.getState(),
    saveState: (state) => this.saveState(state),
    prependActivity: (existing, source, message) =>
      prependActivityEntry(existing, source, message),
  };

  /** Reads current state from localStorage or initializes fresh seed data. */
  public getState(): RestaurantState {
    return readPersistedState();
  }

  /** Persists state to localStorage. */
  public saveState(state: RestaurantState): void {
    writePersistedState(state);
  }

  /** Restores all demo tables, orders, stock, and users to initial seed state. */
  public resetDemoData(): RestaurantState {
    const seed = createSeedState();
    this.saveState(seed);
    return seed;
  }

  /** Sets the active restaurant branch id. */
  public setActiveBranch(branchId: string): RestaurantState {
    const next: RestaurantState = {
      ...this.getState(),
      activeBranchId: branchId,
    };
    this.saveState(next);
    return next;
  }

  /** Binds a service operation to the shared context. */
  private bind<F extends (ctx: ServiceContext, ...args: never[]) => unknown>(
    fn: F,
  ): BoundOp<F> {
    return ((...args: Parameters<BoundOp<F>>) =>
      (fn as unknown as (ctx: ServiceContext, ...a: unknown[]) => unknown)(
        this.ctx,
        ...args,
      )) as BoundOp<F>;
  }

  public readonly resolveSessionByQrToken = this.bind(
    tableOps.resolveSessionByQrToken,
  );
  public readonly openTableSession = this.bind(tableOps.openTableSession);
  public readonly closeTableSession = this.bind(tableOps.closeTableSession);
  public readonly cancelTableReservation = this.bind(
    tableOps.cancelTableReservation,
  );
  public readonly addDiningTable = this.bind(tableOps.addDiningTable);
  public readonly updateDiningTable = this.bind(tableOps.updateDiningTable);
  public readonly deleteDiningTable = this.bind(tableOps.deleteDiningTable);
  public readonly renameTableArea = this.bind(tableOps.renameTableArea);

  public readonly placeOrder = this.bind(orderOps.placeOrder);
  public readonly cancelOrder = this.bind(orderOps.cancelOrder);
  public readonly advanceKitchenOrder = this.bind(orderOps.advanceKitchenOrder);
  public readonly toggleOrderLineReady = this.bind(
    orderOps.toggleOrderLineReady,
  );
  public readonly deliverOrderLines = this.bind(orderOps.deliverOrderLines);

  public readonly paySingleOrder = this.bind(payOps.paySingleOrder);
  public readonly paySessionOrders = this.bind(payOps.paySessionOrders);
  public readonly settleAndCloseSession = this.bind(
    payOps.settleAndCloseSession,
  );
  public readonly createServiceCall = this.bind(payOps.createServiceCall);
  public readonly resolveServiceCall = this.bind(payOps.resolveServiceCall);

  public readonly toggleMenuItemAvailability = this.bind(
    menuOps.toggleMenuItemAvailability,
  );
  public readonly upsertMenuItem = this.bind(menuOps.upsertMenuItem);
  public readonly updateMenuBom = this.bind(menuOps.updateMenuBom);
  public readonly addBranch = this.bind(menuOps.addBranch);
  public readonly toggleBranchActive = this.bind(menuOps.toggleBranchActive);
  public readonly deleteBranch = this.bind(menuOps.deleteBranch);
  public readonly recordWasteDisposal = this.bind(menuOps.recordWasteDisposal);
  public readonly submitCustomerReview = this.bind(
    menuOps.submitCustomerReview,
  );

  public readonly receiveStockBatch = this.bind(invOps.receiveStockBatch);
  public readonly addIngredient = this.bind(invOps.addIngredient);
  public readonly addWarehouse = this.bind(invOps.addWarehouse);
  public readonly finalizeEndOfDayStocktake = this.bind(
    invOps.finalizeEndOfDayStocktake,
  );
  public readonly updateIngredientPrice = this.bind(
    invOps.updateIngredientPrice,
  );

  public readonly addSupplier = this.bind(procOps.addSupplier);
  public readonly createPurchaseOrder = this.bind(procOps.createPurchaseOrder);
  public readonly receivePurchaseOrder = this.bind(
    procOps.receivePurchaseOrder,
  );
  public readonly cancelPurchaseOrder = this.bind(procOps.cancelPurchaseOrder);

  public readonly createVoucher = this.bind(promoOps.createVoucher);
  public readonly upsertVoucher = this.bind(promoOps.upsertVoucher);
  public readonly deleteVoucher = this.bind(promoOps.deleteVoucher);
  public readonly toggleVoucher = this.bind(promoOps.toggleVoucher);
  public readonly createUserAccount = this.bind(promoOps.createUserAccount);
  public readonly updateUserRbac = this.bind(promoOps.updateUserRbac);
  public readonly deleteUserAccount = this.bind(promoOps.deleteUserAccount);
  public readonly updatePortalConfig = this.bind(promoOps.updatePortalConfig);
  public readonly evaluateVoucher = this.bind(promoOps.evaluateVoucher);
  public readonly computeBomMap = this.bind(promoOps.computeBomMap);

  public readonly updateIngredientShelfLifeRule = this.bind(
    shelfOps.updateIngredientShelfLifeRule,
  );
  public readonly updateLabelTemplateConfig = this.bind(
    shelfOps.updateLabelTemplateConfig,
  );
  public readonly upsertPrepTemplate = this.bind(shelfOps.upsertPrepTemplate);
  public readonly openIngredientPackage = this.bind(
    shelfOps.openIngredientPackage,
  );
  public readonly createPrepBatchLabel = this.bind(
    shelfOps.createPrepBatchLabel,
  );
  public readonly reportLabelForDisposal = this.bind(
    shelfOps.reportLabelForDisposal,
  );
  public readonly approveLabelDisposal = this.bind(
    shelfOps.approveLabelDisposal,
  );
  public readonly cancelShelfLifeLabelByAdmin = this.bind(
    menuOps.cancelShelfLifeLabelByAdmin,
  );
}

/** Singleton service instance shared across React components. */
export const restaurantService = new MockRestaurantService();
