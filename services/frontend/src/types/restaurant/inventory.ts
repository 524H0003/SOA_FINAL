/** Warehouse location entity. */
export interface Warehouse {
  /** Unique warehouse identifier. */
  readonly id: string;
  /** Branch identifier owning this warehouse. */
  readonly branchId: string;
  /** Display name of warehouse. */
  readonly name: string;
  /** Storage type description such as Kho lạnh, Kho khô. */
  readonly storageType: string;
}

/** Inventory ingredient tracking physical, held, consumed, and available stock. */
export interface Ingredient {
  /** Unique ingredient identifier. */
  readonly id: string;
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
  /** Standard unit cost in VND governed by Admin/HTTT. */
  readonly standardUnitCost?: number;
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

/** Signed food & beverage supplier entity for procurement and stock intake. */
export interface Supplier {
  /** Unique supplier identifier. */
  readonly id: string;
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
}

/** Procurement lifecycle state for a purchase order. */
export type PurchaseOrderStatus = "PENDING" | "RECEIVED" | "CANCELLED";

/** Individual ingredient line inside a supplier purchase order. */
export interface PurchaseOrderLine {
  /** Referenced ingredient identifier. */
  readonly ingredientId: string;
  /** Snapshot ingredient display name. */
  readonly ingredientName: string;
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
export interface PurchaseOrder {
  /** Human-friendly purchase order code e.g. PO-2026-001. */
  readonly id: string;
  /** Receiving branch identifier. */
  readonly branchId: string;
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

/** Persisted end-of-day stocktake audit report saved on shift closure. */
export interface StocktakeRecord {
  /** Unique audit report identifier. */
  readonly id: string;
  /** Branch identifier where stocktake was finalized. */
  readonly branchId: string;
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
}

/** Type of kitchen shelf-life label: opened raw package or prep batch. */
export type ShelfLifeLabelType = "RAW_OPENED" | "PREP_BATCH";

/** Lifecycle status of an active, reported, or disposed shelf-life label. */
export type ShelfLifeLabelStatus =
  | "ACTIVE"
  | "PENDING_DISPOSAL"
  | "DISPOSED";

/** Standardized semi-finished prep batch template governed by Admin/HTTT. */
export interface PrepTemplate {
  /** Unique prep template identifier. */
  readonly id: string;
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
}

/** Tracked shelf-life label for opened raw ingredients or prep batches. */
export interface ShelfLifeLabel {
  /** Unique batch/label identifier. */
  readonly id: string;
  /** Branch identifier owning this shelf-life label. */
  readonly branchId: string;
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
}

/** Physical stock waste / spoilage disposal record audited by Management & HTTT. */
export interface WasteDisposalRecord {
  /** Unique waste disposal slip identifier. */
  readonly id: string;
  /** Branch identifier where disposal occurred. */
  readonly branchId: string;
  /** Disposed ingredient identifier. */
  readonly ingredientId: string;
  /** Ingredient display name. */
  readonly ingredientName: string;
  /** Disposed quantity deducted from warehouse physical stock. */
  readonly quantity: number;
  /** Ingredient measurement unit e.g. kg, pak. */
  readonly unit: string;
  /** Categorized disposal reason e.g. Làm rớt / Đổ vỡ. */
  readonly reasonCategory: string;
  /** Detailed explanation for HTTT / Admin inspection. */
  readonly reasonDetail: string;
  /** Full name of the manager confirming physical disposal. */
  readonly createdBy: string;
  /** ISO timestamp when disposal slip was recorded. */
  readonly createdAt: string;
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
