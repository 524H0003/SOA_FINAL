import type {
  Ingredient,
  IngredientPriceLog,
  LabelTemplateConfig,
  PrepTemplate,
  PurchaseOrder,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  Warehouse,
  WasteDisposalRecord,
} from "./inventory";
import type {
  ActivityEvent,
  OrderRecord,
  ServiceCall,
  UserAccount,
  Voucher,
} from "./orders";
import type {
  Branch,
  CustomerReview,
  DiningTable,
  MenuItem,
  TableSession,
} from "./venue";

/** One promotional slide shown in the customer home banner carousel. */
export interface PortalBannerSlide {
  /** Main slide headline. */
  readonly title: string;
  /** Subtitle description. */
  readonly subtitle: string;
  /** Highlight badge text. */
  readonly badgeText: string;
  /** Background image URL. */
  readonly imageUrl: string;
}

/** One upcoming event card shown on the customer home page. */
export interface PortalEventItem {
  /** Unique event identifier. */
  readonly id: string;
  /** Event title. */
  readonly title: string;
  /** Schedule window text. */
  readonly scheduleText: string;
  /** Applicable branch or location text. */
  readonly locationText: string;
  /** Short event description. */
  readonly description: string;
  /** Highlight perk text. */
  readonly perkText: string;
  /** Event card image URL. */
  readonly imageUrl: string;
}

/**
 * Configurable storefront banner carousel, events, and announcement on customer
 * home.
 */
export interface PortalConfig {
  /** Carousel slides displayed on customer home. */
  readonly slides: readonly PortalBannerSlide[];
  /** Upcoming events displayed on customer home. */
  readonly events: readonly PortalEventItem[];
  /** Whether top announcement strip is active. */
  readonly announcementActive: boolean;
  /** Announcement message displayed to diners. */
  readonly announcementText: string;
}

/** Entire synchronized state persisted in browser storage. */
export interface RestaurantState {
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
  /** Purchase orders & goods receipts across branches. */
  readonly purchaseOrders: readonly PurchaseOrder[];
  /** Stocktake audit report history. */
  readonly stocktakeHistory: readonly StocktakeRecord[];
  /** Physical waste & spoilage disposal history across branches. */
  readonly wasteRecords?: readonly WasteDisposalRecord[];
  /** Standard ingredient unit cost adjustment logs. */
  readonly ingredientPriceLogs?: readonly IngredientPriceLog[];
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
  /** Live activity feed logs. */
  readonly activities: readonly ActivityEvent[];
  /** Incrementing counter for deterministic human-friendly order codes. */
  readonly orderSequence: number;
  /** Configurable customer portal banner and announcement content. */
  readonly portalConfig?: PortalConfig;
}
