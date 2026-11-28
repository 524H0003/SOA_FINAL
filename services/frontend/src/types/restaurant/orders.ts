import type {
  AccountStatus,
  KitchenStation,
  OrderStatus,
  PaymentStatus,
  UserRole,
} from "./common";

/** Cart draft item before placing an order round. */
export interface CartItem {
  /** Unique cart line identifier combining dish, modifier, and note. */
  readonly lineKey: string;
  /** Referenced menu item id. */
  readonly menuItemId: string;
  /** Dish display name. */
  readonly name: string;
  /** Target kitchen station. */
  readonly station: KitchenStation;
  /** Selected modifier id. */
  readonly modifierId: string;
  /** Selected modifier label. */
  readonly modifierName: string;
  /** Quantity multiplier from modifier for BOM calculation. */
  readonly quantityFactor: number;
  /** Unit price including modifier offset. */
  readonly unitPrice: number;
  /** Number of portions selected. */
  readonly quantity: number;
  /** Optional customer note for the kitchen. */
  readonly note: string;
  /** Optional dish food photography image URL. */
  readonly imageUrl?: string;
}

/** Persisted order line inside an OrderRecord. */
export interface OrderLine {
  /** Referenced menu item id. */
  readonly menuItemId: string;
  /** Snapshot dish name. */
  readonly name: string;
  /** Kitchen station responsible for preparing this line. */
  readonly station: KitchenStation;
  /** Selected modifier label. */
  readonly modifierName: string;
  /** BOM multiplier for this line. */
  readonly quantityFactor: number;
  /** Effective unit price in VND. */
  readonly unitPrice: number;
  /** Ordered quantity. */
  readonly quantity: number;
  /** Special instruction for kitchen. */
  readonly note: string;
  /** Whether kitchen/bar finished preparing this individual dish line. */
  readonly isReady?: boolean;
  /** Whether service staff already delivered this dish line to the table. */
  readonly isDelivered?: boolean;
}

/** Order round record tied to a table session. */
export interface OrderRecord {
  /** Unique order code e.g. ORD-1001. */
  readonly id: string;
  /** Branch identifier. */
  readonly branchId: string;
  /** Table identifier. */
  readonly tableId: string;
  /** Table display number e.g. B02. */
  readonly tableNumber: string;
  /** Associated table session id. */
  readonly sessionId: string;
  /** Sequential round number within the table session. */
  readonly roundNumber: number;
  /** Ordered dish lines. */
  readonly lines: readonly OrderLine[];
  /** Subtotal before voucher discount. */
  readonly subtotal: number;
  /** Applied voucher code if any, otherwise null. */
  readonly voucherCode: string | null;
  /** Discount amount in VND. */
  readonly discountAmount: number;
  /** Final quoted payable total in VND. */
  readonly finalTotal: number;
  /** Current kitchen workflow status. */
  readonly status: OrderStatus;
  /** Payment status of this order round. */
  readonly paymentStatus: PaymentStatus;
  /** Whether kitchen has confirmed ingredient pick from inventory. */
  readonly ingredientsPicked: boolean;
  /** ISO timestamp when order was placed. */
  readonly createdAt: string;
  /** Optional staff service tip amount recorded upon settlement in VND. */
  readonly tipAmount?: number;
  /** Optional ISO timestamp when this order was settled. */
  readonly paidAt?: string;
  /** Reference receipt id when paid, otherwise null. */
  readonly receiptId: string | null;
}

/** Promotion campaign and voucher code configuration. */
export interface Voucher {
  /** Uppercase voucher code e.g. LAU10. */
  readonly code: string;
  /** Campaign title. */
  readonly campaignName: string;
  /** Discount calculation mode. */
  readonly discountType: "PERCENT" | "FIXED";
  /** Percentage (0-100) or fixed VND value. */
  readonly discountValue: number;
  /** Minimum order subtotal required in VND. */
  readonly minOrderAmount: number;
  /** Total redemption quota. */
  readonly usageLimit: number;
  /** Count currently held by unpaid orders. */
  readonly heldCount: number;
  /** Count permanently consumed by paid orders. */
  readonly consumedCount: number;
  /** Count released back due to cancelled unpaid orders. */
  readonly releasedCount: number;
  /** Optional start date in YYYY-MM-DD format. */
  readonly validFrom?: string;
  /** Expiration date in YYYY-MM-DD format. */
  readonly validUntil: string;
  /** Optional maximum VND cap when discountType is PERCENT. */
  readonly maxDiscountAmount?: number | null;
  /** Optional branch id scope; null or omitted applies chain-wide. */
  readonly branchId?: string | null;
  /** True when shown in public quick-pick lists; false for private codes. */
  readonly isPublic?: boolean;
  /** Whether voucher is active. */
  readonly isActive: boolean;
}

/** System user account with 8-bit RBAC permission mask. */
export interface UserAccount {
  /** Unique user identifier. */
  readonly id: string;
  /** Login email address. */
  readonly email: string;
  /** Phone number. */
  readonly phone: string;
  /** Full display name. */
  readonly fullName: string;
  /** Assigned business role. */
  readonly role: UserRole;
  /** Combined 8-bit permission mask. */
  readonly bitmask: number;
  /** Account active or locked state. */
  readonly status: AccountStatus;
}

/** Table service call raised from QR customer screen. */
export interface ServiceCall {
  /** Unique service request id. */
  readonly id: string;
  /** Branch identifier. */
  readonly branchId: string;
  /** Table number calling for service. */
  readonly tableNumber: string;
  /** Request label such as Châm nước lẩu, Thêm chén đũa. */
  readonly requestType: string;
  /** ISO creation timestamp. */
  readonly createdAt: string;
  /** Whether staff has acknowledged this call. */
  readonly resolved: boolean;
}

/** Live operational feed item across services. */
export interface ActivityEvent {
  /** Unique event id. */
  readonly id: string;
  /** Source domain label e.g. Khách hàng, Bếp, Thu ngân, Kho. */
  readonly source: string;
  /** Human-readable Vietnamese event message. */
  readonly message: string;
  /** ISO event timestamp. */
  readonly createdAt: string;
}
