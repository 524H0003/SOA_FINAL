import type { KitchenStation, TableStatus } from "./common";

/** Restaurant branch entity. */
export interface Branch {
  /** Unique branch code or identifier. */
  readonly id: string;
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
export interface TableSession {
  /** Unique session identifier. */
  readonly id: string;
  /** Opaque session token encoded in table QR URL to prevent IDOR tampering. */
  readonly qrToken: string;
  /** Reference to branch id. */
  readonly branchId: string;
  /** Reference to dining table id. */
  readonly tableId: string;
  /** ISO timestamp when session started. */
  readonly openedAt: string;
  /** Number of placed rounds during this session. */
  readonly roundCount: number;
}

/** Dining table entity on the restaurant floor. */
export interface DiningTable {
  /** Unique table identifier. */
  readonly id: string;
  /** Branch identifier owning this table. */
  readonly branchId: string;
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
export interface ItemModifier {
  /** Unique modifier identifier. */
  readonly id: string;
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
export interface MenuItem {
  /** Unique menu item identifier. */
  readonly id: string;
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

/** Customer dining review submitted from table checkout/completion. */
export interface CustomerReview {
  /** Unique review identifier. */
  readonly id: string;
  /** Branch identifier where dining occurred. */
  readonly branchId: string;
  /** Table number e.g. B01. */
  readonly tableNumber: string;
  /** Star rating from 1 to 5. */
  readonly rating: number;
  /** Topic summary tag e.g. Món ăn, Phục vụ, Không gian. */
  readonly topic: string;
  /** Customer comment text. */
  readonly comment: string;
  /** ISO timestamp when review was submitted. */
  readonly createdAt: string;
}
