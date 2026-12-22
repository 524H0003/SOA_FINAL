/** Role identifier for system users. */
export type UserRole =
  "CUSTOMER" | "CASHIER" | "KITCHEN" | "MANAGER" | "MARKETING" | "ADMIN";

/** Kitchen preparation station mapped from dish category. */
export type KitchenStation = "HOT_POT" | "COLD_PREP" | "BAR";

/** Physical table status in a branch floor map. */
export type TableStatus =
  "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

/** Order lifecycle status matching kitchen progression. */
export type OrderStatus =
  | "AWAITING_CONFIRMATION"
  | "PENDING_KITCHEN"
  | "PREPARING"
  | "SERVED"
  | "COMPLETED"
  | "CANCELLED";

/** Payment status of a placed order. */
export type PaymentStatus = "UNPAID" | "PAID_ONLINE" | "PAID_CASH";

/** Active account status. */
export type AccountStatus = "ACTIVE" | "LOCKED";

/** UI theme mode supported by Tailwind CSS variables. */
export type ThemeMode = "light" | "dark";

/**
 * Permission bitmask definitions aligned with backend 16-bit RBAC
 * specification.
 */
export interface PermissionBits {
  /** Bit 0 (1): Read personal profile. */
  readonly USER_READ: number;
  /** Bit 1 (2): Create, update, lock user accounts and assign permissions. */
  readonly USER_WRITE: number;
  /** Bit 2 (4): Manage branches, categories, dishes, and availability. */
  readonly MENU_MANAGE: number;
  /** Bit 3 (8): Create customer or cashier orders and manage tables. */
  readonly ORDER_CREATE: number;
  /** Bit 4 (16): Process orders in kitchen KDS and print shelf-life labels. */
  readonly ORDER_PROCESS: number;
  /** Bit 5 (32): Manage warehouses, ingredients, BOM, stocktake, and waste. */
  readonly INVENTORY_MAN: number;
  /** Bit 6 (64): Collect payments, session settlement, and cash receipts. */
  readonly PAYMENT_MAN: number;
  /** Bit 7 (128): Manage marketing campaigns and vouchers. */
  readonly PROMO_MANAGE: number;
  /** Bit 8 (256): Update ingredient unit cost with price history (UC-037). */
  readonly INVENTORY_PRICE_WRITE: number;
  /**
   * Bit 9 (512): Configure shelf-life rules, templates, and label layout
   * (UC-038).
   */
  readonly SHELF_LIFE_CONFIG: number;
  /**
   * Bit 10 (1024): View Revenue/BOM Cost Matrix, Tip Pool, and reviews
   * (UC-040).
   */
  readonly REPORT_VIEW: number;
  /** Bit 11 (2048): Manage food suppliers and primary/backup config (UC-042). */
  readonly SUPPLIER_MANAGE: number;
  /** Bit 12 (4096): Manage dish recipes and BOM (UC-020). */
  readonly RECIPE_MANAGE: number;
  /** Bit 13 (8192): Create, receive, and cancel purchase orders (UC-042). */
  readonly PO_MANAGE: number;
}

/** Canonical 16-bit RBAC permission bit flags (bits 0..13 active). */
export const PERMISSIONS: PermissionBits = {
  USER_READ: 1,
  USER_WRITE: 2,
  MENU_MANAGE: 4,
  ORDER_CREATE: 8,
  ORDER_PROCESS: 16,
  INVENTORY_MAN: 32,
  PAYMENT_MAN: 64,
  PROMO_MANAGE: 128,
  INVENTORY_PRICE_WRITE: 256,
  SHELF_LIFE_CONFIG: 512,
  REPORT_VIEW: 1024,
  SUPPLIER_MANAGE: 2048,
  RECIPE_MANAGE: 4096,
  PO_MANAGE: 8192,
};

/** Default 16-bit RBAC bitmask presets aligned with backend ROLE_BITMASKS. */
export const ROLE_DEFAULT_BITMASKS: Record<UserRole, number> = {
  CUSTOMER: 1,
  CASHIER: 73,
  KITCHEN: 17,
  MARKETING: 129,
  MANAGER: 13417,
  ADMIN: 6919,
};

/** Minimal entity with only an identifier. */
export interface EntityWithId {
  readonly id: string;
}

/** Entity scoped to a branch. */
export interface BranchEntity extends EntityWithId {
  readonly branchId: string;
}

/** Entity with creation timestamp. */
export interface TimestampedEntity extends EntityWithId {
  readonly createdAt: string;
}

/** Branch-scoped entity with creation timestamp. */
export interface TimestampedBranchEntity extends BranchEntity {
  readonly createdAt: string;
}

/** Definition of one permission bit for UI rendering in RBAC sheet. */
export interface PermissionMeta {
  /** Numeric bit value (power of 2). */
  readonly bit: number;
  /** Machine code matching README documentation. */
  readonly code: string;
  /** Human-readable Vietnamese label. */
  readonly label: string;
  /** Short Vietnamese description of allowed operations. */
  readonly description: string;
}

/** Restaurant branch entity. */
export interface Branch extends EntityWithId {
  /** Parent restaurant identifier used when creating sibling branches. */
  readonly restaurantId: string;
  /** Display name of the branch. */
  readonly name: string;
  /** Street address of the branch. */
  readonly address: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Whether the branch is open for operations. */
  readonly isActive: boolean;
}

/** Active dining session tied to an occupied table. */
export interface TableSession extends BranchEntity {
  /** Opaque session token encoded in table QR URL to prevent IDOR tampering. */
  readonly qrToken: string;
  /** Reference to dining table id. */
  readonly tableId: string;
  /** ISO timestamp when session started. */
  readonly openedAt: string;
  /** Number of placed rounds during this session. */
  readonly roundCount: number;
}

/** Dining table entity on the restaurant floor. */
export interface DiningTable extends BranchEntity {
  /** Display code such as B01, B02. */
  readonly tableNumber: string;
  /** Seating area name such as Tầng 1, Tầng 2, VIP. */
  readonly areaName: string;
  /** Maximum guest seating capacity. */
  readonly capacity: number;
  /** Current occupancy state. */
  readonly status: TableStatus;
  /** Currently active session id if occupied, otherwise null. */
  readonly activeSessionId: string | null;
}

/** Dish customization modifier option matching ERD item_modifiers. */
export interface ItemModifier extends EntityWithId {
  /** Display name such as Ít cay, Đĩa lớn. */
  readonly name: string;
  /** Multiplier applied to base ingredient BOM quantity. */
  readonly quantityFactor: number;
  /** Extra price added or subtracted in VND. */
  readonly additionalPrice: number;
}

/** Bill of materials line linking a dish to an inventory ingredient. */
export interface BomItem {
  /** Logical reference id to inventory ingredient. */
  readonly ingredientId: string;
  /** Snapshot name of the ingredient for quick kitchen display. */
  readonly ingredientName: string;
  /** Base quantity consumed per single dish serving. */
  readonly baseQuantity: number;
  /** Measurement unit such as kg, lít, gói. */
  readonly unit: string;
}

/** Hotpot À la carte menu item. */
export interface MenuItem extends EntityWithId {
  /** Menu category name. */
  readonly category: string;
  /** Target kitchen preparation station. */
  readonly station: KitchenStation;
  /** Display name of the dish. */
  readonly name: string;
  /** Short appetizing Vietnamese description. */
  readonly description: string;
  /** Base unit price in VND. */
  readonly price: number;
  /** Whether the dish is currently available for ordering. */
  readonly isAvailable: boolean;
  /** Available modifier choices for this dish. */
  readonly modifiers: readonly ItemModifier[];
  /** Ingredient recipe (BOM) consumed when ordered. */
  readonly bom: readonly BomItem[];
  /** Optional food photography image URL. */
  readonly imageUrl?: string;
  /** Optional merchandising promotional badge. */
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
  /** Optional standardized preparation & plating SOP steps configured by Admin. */
  readonly recipeSteps?: readonly string[];
}

/** Warehouse location entity. */
export interface Warehouse extends BranchEntity {
  /** Display name of warehouse. */
  readonly name: string;
  /** Warehouse type: MAIN (main warehouse) or ZONE (Kitchen / Bar zone). */
  readonly warehouseType: "MAIN" | "ZONE";
  /** Parent warehouse UUID (required for ZONE, null for MAIN). */
  readonly parentWarehouseId: string | null;
  /** Whether this is the default warehouse for the branch. */
  readonly isDefault: boolean;
  /** Storage type description such as Kho lạnh, Kho khô. */
  readonly storageType: string;
  /** Optional physical location/address. */
  readonly location?: string | null;
  /** Whether the warehouse is active. */
  readonly isActive?: boolean;
}

/** Inventory ingredient tracking physical, held, consumed, and available stock. */
export interface Ingredient extends EntityWithId {
  /** Restaurant-owned unique ingredient SKU code (e.g. NVL-XXXXXXXX). */
  readonly sku?: string;
  /** Standard unit cost in VND used by COGS reports. */
  readonly standardUnitCost?: number;
  /** Warehouse identifier storing this ingredient. */
  readonly warehouseId: string;
  /** Ingredient display name. */
  readonly name: string;
  /** Operational food group e.g. Thịt & Viên thả lẩu, Hải sản tươi sống. */
  readonly category?: string;
  /** Unit of measurement. */
  readonly unit: string;
  /** Physical quantity currently in warehouse. */
  readonly physical: number;
  /** Quantity temporarily reserved (hold) by active unpaid/unpicked orders. */
  readonly hold: number;
  /** Quantity consumed during the day waiting for end-of-day physical deduction. */
  readonly consumedToday: number;
  /** Low-stock warning threshold on available quantity. */
  readonly minThreshold: number;
  /** Primary supplier expiry date in YYYY-MM-DD format. */
  readonly primaryExpiryDate?: string;
  /** Standard shelf-life hours after opening package (configured by Admin). */
  readonly openedShelfLifeHours?: number;
  readonly storageCondition?: string;
  /** Current unit purchase cost in VND for BOM Cost Matrix (UC-037). */
  readonly unitCost?: number;
  /** Optional supplier reference (id, contract code, or name). */
  readonly supplierRef?: string;
  /** Whether ingredient is active (ON/OFF). */
  readonly isActive?: boolean;
  readonly specification?: string;
  readonly usageInstructions?: string;
  readonly imageUrl?: string;
  readonly updatedAt?: string;
}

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
  /** True once this line has been delivered to the table. */
  readonly isDelivered?: boolean;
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
}

/** Order round record tied to a table session. */
export interface OrderRecord extends TimestampedBranchEntity {
  /** ISO timestamp when the order was paid. */
  readonly paidAt?: string;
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
  /** Reference receipt id when paid, otherwise null. */
  readonly receiptId: string | null;
  /** Optional separated staff tip amount (BR-023 / UC-044). */
  readonly tipAmount?: number;
  /** Optional server-generated SePay VietQR URL for online payment. */
  readonly qrUrl?: string | null;
  /** Optional SePay / cash payment reconciliation reference code. */
  readonly paymentReference?: string | null;
}

/** Promotion campaign and voucher code configuration. */
export interface Voucher {
  /** Optional backend campaign UUID for PATCH/DELETE calls. */
  readonly id?: string;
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
  /** Authoritative total VND discount applied from promotion-service. */
  readonly totalDiscountApplied?: number;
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

/** System user account with 16-bit RBAC permission mask. */
export interface UserAccount extends EntityWithId {
  /** Login email address. */
  readonly email: string;
  /** Phone number. */
  readonly phone: string;
  /** Full display name. */
  readonly fullName: string;
  /** Assigned business role. */
  readonly role: UserRole;
  /** Combined 16-bit permission mask. */
  readonly bitmask: number;
  /** Account active or locked state. */
  readonly status: AccountStatus;
  /** Assigned branch UUID or null for chain-wide roles. */
  readonly branchId?: string | null;
}

/** Table service call raised from QR customer screen. */
export interface ServiceCall extends TimestampedBranchEntity {
  /** Table number calling for service. */
  readonly tableNumber: string;
  /** Request label such as Châm nước lẩu, Thêm chén đũa. */
  readonly requestType: string;
  /** Whether staff has acknowledged this call. */
  readonly resolved: boolean;
}

/** Live operational feed item across services. */
export interface ActivityEvent extends TimestampedEntity {
  /** Source domain label e.g. Khách hàng, Bếp, Thu ngân, Kho. */
  readonly source: string;
  /** Human-readable Vietnamese event message. */
  readonly message: string;
}

/** Signed food & beverage supplier entity for procurement and stock intake. */
export interface Supplier extends EntityWithId {
  /** Registered supplier company name. */
  readonly name: string;
  /** Contact phone number for ordering. */
  readonly phone: string;
  /** Supplied product group such as Thịt bò, Hải sản, Rau củ. */
  readonly category: string;
  /** Signed framework contract reference code. */
  readonly contractCode: string;
  /** Whether supplier contract is active. */
  readonly isActive: boolean;
  /** Default primary supplier flag. */
  readonly isPrimary?: boolean;
  /** Ordered list of backup supplier IDs. */
  readonly backupSupplierIds?: readonly string[];
}

/** Procurement lifecycle state for a purchase order. */
export type PurchaseOrderStatus = "PENDING" | "RECEIVED" | "CANCELLED";

/** Individual ingredient line inside a supplier purchase order. */
export interface PurchaseOrderLine {
  /** Referenced ingredient identifier. */
  readonly ingredientId: string;
  /** Snapshot ingredient display name. */
  readonly ingredientName: string;
  /** Supplier-assigned SKU saved when placing/receiving this line. */
  readonly supplierSku?: string;
  /** Optional supplier catalog item name snapshot. */
  readonly supplierItemName?: string;
  /** Measurement unit such as kg, lít. */
  readonly unit: string;
  /** Ordered quantity requested from supplier. */
  readonly orderedQty: number;
  /** Actual hand-counted quantity received at warehouse dock. */
  readonly receivedQty: number;
  /** Negotiated unit cost in VND. */
  readonly unitCost: number;
}

/** Supplier purchase order tracking ordering, hand-counting, and stock posting. */
export interface PurchaseOrder extends BranchEntity {
  /** Supplier identifier. */
  readonly supplierId: string;
  /** Snapshot supplier company name. */
  readonly supplierName: string;
  /** Order date in YYYY-MM-DD format. */
  readonly orderDate: string;
  /** Expected delivery date in YYYY-MM-DD format. */
  readonly expectedDate: string;
  /** ISO timestamp when goods receipt was posted to stock, or null. */
  readonly receivedAt: string | null;
  /** Current procurement status. */
  readonly status: PurchaseOrderStatus;
  /** Optional procurement or delivery note. */
  readonly note: string;
  /** Ordered ingredient lines. */
  readonly lines: readonly PurchaseOrderLine[];
}

/** Stock transfer line entity. */
export interface StockTransferLineRecord {
  readonly id: string;
  readonly ingredientId: string;
  readonly lotNo: string;
  readonly expiryDate: string;
  readonly requestedQty: number;
  readonly shippedQty: number;
  readonly receivedQty: number;
  readonly unit: string;
  readonly status: string;
}

/** Stock transfer document moving goods from MAIN -> ZONE (Kitchen / Bar). */
export interface StockTransferRecord {
  readonly id: string;
  readonly documentNo: string;
  readonly sourceWarehouseId: string;
  readonly destWarehouseId: string;
  readonly status: string;
  readonly requestedAt: string;
  readonly shippedAt?: string | null;
  readonly receivedAt?: string | null;
  readonly notes?: string | null;
  readonly lines: readonly StockTransferLineRecord[];
}

/** Stock level snapshot for one ingredient inside a specific warehouse. */
export interface WarehouseStockItem {
  /** Owning warehouse UUID. */
  readonly warehouseId: string;
  /** Ingredient UUID. */
  readonly ingredientId: string;
  /** Restaurant internal SKU code for this ingredient. */
  readonly sku?: string;
  /** Ingredient display name. */
  readonly ingredientName: string;
  /** Measurement unit e.g. kg, l. */
  readonly unit: string;
  /** Physical quantity currently in this warehouse. */
  readonly quantityOnHand: number;
  /** Reserved hold quantity in this warehouse. */
  readonly reservedQuantity: number;
  /** Available usable quantity in this warehouse. */
  readonly availableQuantity: number;
  /** Ingredient minimum threshold for low-stock warnings. */
  readonly minThreshold: number;
}

/** Per-dish daily availability synced across ZONE & MAIN warehouses. */
export interface DailyStockAvailabilityRecord {
  readonly id: string;
  readonly branchId: string;
  readonly shiftDate: string;
  readonly menuItemId: string;
  readonly maxServings: number;
  readonly mainMaxServings: number;
  readonly isLowStock: boolean;
  readonly needsReplenishment: boolean;
  readonly isAvailable: boolean;
  readonly limitingIngredientId?: string | null;
}

/** Mapped supplier and supplier SKU entry linked to an internal ingredient. */
export interface SupplierSkuMapping extends EntityWithId {
  /** Supplier UUID. */
  readonly supplierId: string;
  /** Restaurant ingredient UUID. */
  readonly ingredientId: string;
  /** External supplier SKU code for ordering/intake. */
  readonly supplierSku: string;
  /** Optional product name used on supplier invoices. */
  readonly supplierItemName?: string;
}

/** Supplier detail attached to a persisted stocktake count row. */
export interface StocktakeLineSupplier {
  /** Supplier UUID. */
  readonly supplierId: string;
  /** Supplier company name. */
  readonly supplierName: string;
  /** Mapped supplier SKU code. */
  readonly supplierSku: string;
  /** Optional supplier catalog item name. */
  readonly supplierItemName?: string;
}

/** Detailed per-ingredient count & shrinkage row persisted in stocktake audit. */
export interface StocktakeLineDetail {
  /** Ingredient UUID. */
  readonly ingredientId: string;
  /** Restaurant internal SKU code. */
  readonly ingredientSku?: string;
  /** Ingredient display name. */
  readonly ingredientName: string;
  /** Measurement unit. */
  readonly unit: string;
  /** Expected book quantity before closing. */
  readonly bookQuantity: number;
  /** Counted actual physical quantity. */
  readonly countedQuantity: number;
  /** Manually reported waste/spoilage loss quantity. */
  readonly manualLossQuantity: number;
  /** Counted minus expected book variance. */
  readonly variance: number;
  /** Ingredient standard unit cost in VND. */
  readonly unitCost: number;
  /** Effective shrinkage quantity for VND calculation. */
  readonly lossQuantity: number;
  /** Monetary shrinkage value in VND for this line. */
  readonly lossValue: number;
  /** Suppliers & supplier SKUs mapped to this ingredient. */
  readonly suppliers: readonly StocktakeLineSupplier[];
}

/** Persisted end-of-day stocktake audit report saved on shift closure. */
export interface StocktakeRecord extends BranchEntity {
  /** ISO timestamp when stocktake was finalized. */
  readonly closedAt: string;
  /** Full name of manager who posted end-of-day stocktake. */
  readonly closedBy: string;
  /** Total number of audited branch ingredients. */
  readonly totalItems: number;
  /** Number of ingredients with actual vs expected variance. */
  readonly discrepancyCount: number;
  /** Concise Vietnamese summary of key variances or exact match. */
  readonly summary: string;
  /** Monetary shrinkage value in VND. */
  readonly shrinkageValue?: number;
  /** Alert threshold triggered flag. */
  readonly shrinkageAlertTriggered?: boolean;
  /** Lifecycle status OPEN or CLOSED. */
  readonly status?: string;
  /** Detailed per-ingredient count, supplier, and loss breakdown. */
  readonly counts?: readonly StocktakeLineDetail[];
}

/** Type of kitchen shelf-life label: opened raw package or prep batch. */
export type ShelfLifeLabelType = "RAW_OPENED" | "PREP_BATCH";

/** Lifecycle status of an active, reported, or disposed shelf-life label. */
export type ShelfLifeLabelStatus = "ACTIVE" | "PENDING_DISPOSAL" | "DISPOSED";

/** Standardized semi-finished prep batch template governed by Admin/HTTT. */
export interface PrepTemplate extends EntityWithId {
  /** Semi-finished prep item name e.g. Nước lẩu Thái pha sẵn 10L. */
  readonly name: string;
  /** Primary source ingredient id limiting max shelf-life. */
  readonly sourceIngredientId: string;
  /** Source ingredient display name. */
  readonly sourceIngredientName: string;
  /** Standard unit for batch output e.g. Lít, Khay, Phần. */
  readonly unit: string;
  /** Standard shelf-life hours after preparation (configured by Admin). */
  readonly prepShelfLifeHours: number;
  readonly storageCondition?: string;
  readonly code?: string;
  readonly isActive?: boolean;
  readonly updatedAt?: string;
}

/** Tracked shelf-life label for opened raw ingredients or prep batches. */
export interface ShelfLifeLabel extends BranchEntity {
  /** Label category distinguishing opened raw goods vs prep batches. */
  readonly labelType: ShelfLifeLabelType;
  /** Referenced raw ingredient id. */
  readonly ingredientId: string;
  /** Referenced prep template id when labelType is PREP_BATCH. */
  readonly prepTemplateId?: string;
  /** Display name of the opened ingredient or prep batch. */
  readonly itemName: string;
  /** Human-readable quantity note e.g. 1 gói, 2 khay. */
  readonly batchQtyLabel: string;
  /** Numeric stock quantity to deduct when manager approves disposal. */
  readonly deductStockQty: number;
  /** Unit of measurement for stock deduction. */
  readonly unit: string;
  /** ISO timestamp when package was opened or prep batch was made. */
  readonly startedAt: string;
  /** Effective expiry ISO timestamp = min(primary expiry, secondary expiry). */
  readonly effectiveExpiryAt: string;
  /** Current lifecycle status (Kitchen reports, Manager disposes). */
  readonly status: ShelfLifeLabelStatus;
  /** Staff full name who opened package or created prep batch. */
  readonly createdBy: string;
  /** Optional disposal reason reported by kitchen. */
  readonly disposalNote?: string;
  /** ISO timestamp when kitchen reported item for disposal. */
  readonly reportedAt?: string;
  /** Manager full name who approved stock deduction. */
  readonly disposedBy?: string;
  /** ISO timestamp when manager finalized disposal. */
  readonly disposedAt?: string;
  /** ISO timestamp of latest status or metadata update. */
  readonly updatedAt?: string;
}

/** Physical stock waste / spoilage disposal record audited by Management & HTTT. */
export interface WasteDisposalRecord extends TimestampedBranchEntity {
  /** Disposed ingredient identifier. */
  readonly ingredientId: string;
  /** Ingredient display name. */
  readonly ingredientName: string;
  /** Disposed quantity deducted from warehouse physical stock. */
  readonly quantity: number;
  /** Unit cost in VND at disposal time. */
  readonly unitCost?: number;
  /** Monetary loss value in VND (quantity * unitCost). */
  readonly lossValue?: number;
  /** Ingredient measurement unit e.g. kg, pak. */
  readonly unit: string;
  /** Categorized disposal reason e.g. Làm rớt / Đổ vỡ. */
  readonly reasonCategory: string;
  /** Detailed explanation for HTTT / Admin inspection. */
  readonly reasonDetail: string;
  /** Full name of the manager confirming physical disposal. */
  readonly createdBy: string;
}

/** Thermal sticker layout & content configuration governed by Admin/HTTT. */
export interface LabelTemplateConfig {
  /** Header text printed at top of each thermal label. */
  readonly headerTitle: string;
  /** Whether to show NVL KHUI / BTP SƠ CHẾ type badge. */
  readonly showTypeBadge: boolean;
  /** Whether to show opening / preparation timestamp. */
  readonly showStartedAt: boolean;
  /** Whether to show printed staff name. */
  readonly showCreatedBy: boolean;
  /** Optional storage or FIFO handling note printed at bottom. */
  readonly storageNote: string;
}

/** Customer dining review submitted from table checkout/completion. */
export interface CustomerReview extends TimestampedBranchEntity {
  /** Table number e.g. B01. */
  readonly tableNumber: string;
  /** Optional customer display name. */
  readonly customerName?: string;
  /** Optional customer phone number for follow-up support. */
  readonly customerPhone?: string;
  /** Star rating from 1 to 5. */
  readonly rating: number;
  /** Topic summary tag e.g. Món ăn, Phục vụ, Không gian. */
  readonly topic: string;
  /** Customer comment text. */
  readonly comment: string;
}

/** Entire synchronized state persisted in browser storage. */
export interface RestaurantState {
  /** Ingredient unit price adjustment history. */
  readonly ingredientPriceLogs?: readonly IngredientPriceLog[];
  /** Restaurant branches. */
  readonly branches: readonly Branch[];
  /** Currently selected active branch id. */
  readonly activeBranchId: string;
  /** Dining tables across branches. */
  readonly tables: readonly DiningTable[];
  /** Active and closed table sessions. */
  readonly sessions: readonly TableSession[];
  /** Hotpot menu catalog. */
  readonly menuItems: readonly MenuItem[];
  /** Warehouses across branches. */
  readonly warehouses: readonly Warehouse[];
  /** Per-warehouse ingredient stock levels across MAIN and ZONE warehouses. */
  readonly warehouseStocks?: readonly WarehouseStockItem[];
  /** Internal stock transfers moving MAIN -> ZONE. */
  readonly stockTransfers?: readonly StockTransferRecord[];
  /** Per-dish daily availability synced across ZONE & MAIN warehouses. */
  readonly dailyAvailability?: readonly DailyStockAvailabilityRecord[];
  /** Inventory ingredients. */
  readonly ingredients: readonly Ingredient[];
  /** Standardized prep batch templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Active, reported, and disposed shelf-life labels across branches. */
  readonly shelfLifeLabels: readonly ShelfLifeLabel[];
  /** Thermal label layout & content settings configured by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Signed procurement suppliers. */
  readonly suppliers: readonly Supplier[];
  /** Many-to-one external supplier SKU mappings to restaurant ingredients. */
  readonly supplierSkus?: readonly SupplierSkuMapping[];
  /** Purchase orders & goods receipts across branches. */
  readonly purchaseOrders: readonly PurchaseOrder[];
  /** Stocktake audit report history. */
  readonly stocktakeHistory: readonly StocktakeRecord[];
  /** Physical waste & spoilage disposal history across branches. */
  readonly wasteRecords?: readonly WasteDisposalRecord[];
  /** All placed order rounds. */
  readonly orders: readonly OrderRecord[];
  /** Marketing vouchers. */
  readonly vouchers: readonly Voucher[];
  /** User accounts. */
  readonly users: readonly UserAccount[];
  /** Customer table service calls. */
  readonly serviceCalls: readonly ServiceCall[];
  /** Customer dining ratings and feedback reviews. */
  readonly reviews: readonly CustomerReview[];
  /** Customer home storefront banner & announcement configuration. */
  readonly portalConfig?: PortalConfig;
  /** Live activity feed logs. */
  readonly activities: readonly ActivityEvent[];
  /** Incrementing counter for deterministic human-friendly order codes. */
  readonly orderSequence: number;
}

/** Standardized result wrapper returned by service mutations. */
export interface OperationResult<T> {
  /** True when operation succeeded. */
  readonly ok: boolean;
  /** Concise Vietnamese feedback message. */
  readonly message: string;
  /** Optional returned payload on success. */
  readonly data?: T;
  /** Optional server-side validation messages keyed by form field. */
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

/** Audit record whenever Admin/HTTT adjusts standard ingredient cost. */
export interface IngredientPriceLog {
  /** Unique price log identifier. */
  readonly id: string;
  /** Branch identifier where adjustment was recorded. */
  readonly branchId: string;
  /** Adjusted ingredient identifier. */
  readonly ingredientId: string;
  /** Ingredient display name. */
  readonly ingredientName: string;
  /** Ingredient unit e.g. KG, PAK. */
  readonly unit: string;
  /** Previous unit cost in VND. */
  readonly oldUnitCost: number;
  /** New unit cost in VND. */
  readonly newUnitCost: number;
  /** Reason for price adjustment. */
  readonly reason: string;
  /** Full name of Admin/HTTT user who updated the price. */
  readonly updatedBy: string;
  /** ISO timestamp of adjustment. */
  readonly updatedAt: string;
}

/** Single hero banner slide displayed on customer home page. */
export interface PortalBannerSlide {
  readonly title: string;
  readonly subtitle: string;
  readonly badgeText: string;
  readonly imageUrl: string;
}

/** Storefront banner & announcement configuration managed by Marketing/Admin. */
export interface PortalConfig {
  readonly slides: readonly PortalBannerSlide[];
  readonly announcementActive: boolean;
  readonly announcementText: string;
}
