import { createSeedState } from "@/src/services/seedData";
import type {
  AccountStatus,
  ActivityEvent,
  BomItem,
  Branch,
  CartItem,
  CustomerReview,
  DiningTable,
  Ingredient,
  IngredientPriceLog,
  ItemModifier,
  KitchenStation,
  LabelTemplateConfig,
  MenuItem,
  OperationResult,
  OrderLine,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  PrepTemplate,
  PurchaseOrder,
  PurchaseOrderLine,
  RestaurantState,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  UserAccount,
  UserRole,
  Voucher,
  Warehouse,
  WasteDisposalRecord,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Parameters required to submit one hotpot order round. */
export interface PlaceOrderParams {
  /** Target dining table id. */
  readonly tableId: string;
  /** Cart lines included in this round. */
  readonly items: readonly CartItem[];
  /** Applied promotional voucher code if any, otherwise null. */
  readonly voucherCode: string | null;
  /** True when paid immediately via online QR gateway. */
  readonly payOnlineNow: boolean;
}

/** Input payload for creating or updating a menu item. */
export interface UpsertMenuItemPayload {
  /** Optional existing menu item id when updating. */
  readonly id?: string;
  /** Display name of the dish. */
  readonly name: string;
  /** Menu category label. */
  readonly category: string;
  /** Kitchen preparation station. */
  readonly station: KitchenStation;
  /** Base selling price in VND. */
  readonly price: number;
  /** Short appetizing description. */
  readonly description: string;
  /** Optional dish photo URL or uploaded data URI. */
  readonly imageUrl?: string;
  /** Optional merchandising badge (HOT, NEW, BEST_SELLER). */
  readonly badge?: "HOT" | "NEW" | "BEST_SELLER";
}

const DEFAULT_WASTE_RECORDS: readonly WasteDisposalRecord[] = [
  {
    id: "WST-1001",
    branchId: "CN-Q1",
    ingredientId: "ING-SQUID",
    ingredientName: "Mực trứng Phan Thiết",
    quantity: 0.5,
    unit: "KG",
    reasonCategory: "Làm rớt / Đổ vỡ",
    reasonDetail:
      "Nhân viên sơ chế làm rớt khay mực trong ca tối, không thể phục vụ.",
    createdBy: "Lê Hoàng Nam (Quản lý)",
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: "WST-1002",
    branchId: "CN-Q1",
    ingredientId: "ING-VEGGIE",
    ingredientName: "Rau & Nấm lẩu tổng hợp",
    quantity: 1.2,
    unit: "KG",
    reasonCategory: "Quá hạn sử dụng",
    reasonDetail:
      "Rau nấm cuối ca có dấu hiệu héo, quá hạn bảo quản 24h sau sơ chế.",
    createdBy: "Lê Hoàng Nam (Quản lý)",
    createdAt: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: "WST-1003",
    branchId: "CN-Q1",
    ingredientId: "ING-BEEF",
    ingredientName: "Ba chỉ bò Mỹ thái lát",
    quantity: 0.8,
    unit: "KG",
    reasonCategory: "Hư hỏng bảo quản",
    reasonDetail:
      "Khay thịt để gần cửa tủ mát bị đổi màu, Quản lý kiểm tra quyết định hủy.",
    createdBy: "Lê Hoàng Nam (Quản lý)",
    createdAt: new Date(Date.now() - 22 * 3600000).toISOString(),
  },
];

/** Input payload for adding a new inventory ingredient. */
export interface AddIngredientPayload {
  /** Ingredient name. */
  readonly name: string;
  /** Operational food group category. */
  readonly category?: string;
  /** Owning warehouse id. */
  readonly warehouseId: string;
  /** Unit of measurement. */
  readonly unit: string;
  /** Initial physical stock count. */
  readonly physical: number;
  /** Low-stock alert threshold. */
  readonly minThreshold: number;
  /** Optional primary supplier expiry date (YYYY-MM-DD). */
  readonly primaryExpiryDate?: string;
  /** Optional standard shelf-life hours after opening package. */
  readonly openedShelfLifeHours?: number;
}

/** Input payload for registering a signed food & beverage supplier. */
export interface AddSupplierPayload {
  /** Registered supplier company name. */
  readonly name: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Supplied product group description. */
  readonly category: string;
  /** Signed framework contract reference code. */
  readonly contractCode: string;
}

/** Single requested ingredient line when creating a supplier purchase order. */
export interface CreatePurchaseOrderLineInput {
  /** Target branch ingredient identifier. */
  readonly ingredientId: string;
  /** Ordered quantity requested from supplier. */
  readonly orderedQty: number;
  /** Negotiated unit cost in VND. */
  readonly unitCost: number;
}

/** Input payload for creating a new supplier purchase order. */
export interface CreatePurchaseOrderPayload {
  /** Destination branch identifier. */
  readonly branchId: string;
  /** Signed supplier identifier. */
  readonly supplierId: string;
  /** Order date in YYYY-MM-DD format. */
  readonly orderDate: string;
  /** Expected delivery date in YYYY-MM-DD format. */
  readonly expectedDate: string;
  /** Optional procurement or delivery note. */
  readonly note: string;
  /** Ingredient lines requested from supplier. */
  readonly lines: readonly CreatePurchaseOrderLineInput[];
}

/** Input payload for creating or updating a promotional voucher. */
export interface CreateVoucherPayload {
  /** Original code when editing an existing voucher. */
  readonly originalCode?: string;
  /** Uppercase voucher code. */
  readonly code: string;
  /** Promotional campaign title. */
  readonly campaignName: string;
  /** Discount calculation method. */
  readonly discountType: "PERCENT" | "FIXED";
  /** Percentage or fixed VND discount amount. */
  readonly discountValue: number;
  /** Optional maximum VND cap when discountType is PERCENT. */
  readonly maxDiscountAmount?: number | null;
  /** Minimum qualifying subtotal in VND. */
  readonly minOrderAmount: number;
  /** Maximum redemption count allowed. */
  readonly usageLimit: number;
  /** Optional start date in YYYY-MM-DD format. */
  readonly validFrom?: string;
  /** Expiration date in YYYY-MM-DD format. */
  readonly validUntil: string;
  /** Optional branch scope id; null means chain-wide. */
  readonly branchId?: string | null;
  /** True when visible in public quick-pick lists. */
  readonly isPublic?: boolean;
}

/** Input payload for creating a new system user account. */
export interface CreateUserPayload {
  /** User full display name. */
  readonly fullName: string;
  /** Account login email. */
  readonly email: string;
  /** Contact phone number. */
  readonly phone: string;
  /** Assigned business role. */
  readonly role: UserRole;
  /** 8-bit RBAC permission mask. */
  readonly bitmask: number;
}

/** Evaluated voucher calculation result returned by evaluateVoucher. */
export interface VoucherEvalResult {
  /** True when code is empty or valid for order subtotal. */
  readonly ok: boolean;
  /** Vietnamese validation or confirmation message. */
  readonly message: string;
  /** Canonical uppercase voucher code applied, or null. */
  readonly appliedCode: string | null;
  /** Computed discount value in VND. */
  readonly discountAmount: number;
}

/** Resolved active dining table and session matched by opaque QR token. */
export interface ResolvedQrSession {
  /** Dining table owning the active session. */
  readonly table: DiningTable;
  /** Valid active session record. */
  readonly session: TableSession;
}

const STORAGE_KEY = "soa_hotpot_state_v4";

/** Computes available stock: physical minus active hold and daily consumed. */
export function computeAvailableStock(ing: Ingredient): number {
  const val = ing.physical - ing.hold - ing.consumedToday;
  return Math.max(0, Number(val.toFixed(3)));
}

/** Parses raw JSON string into unknown without creating an unsafe any binding. */
function parseUnknownJson(raw: string): unknown {
  return JSON.parse(raw);
}

/** Runtime array check preserving strict caller types without any[] narrowing. */
function isArrayRuntime(val: unknown): boolean {
  return Array.isArray(val);
}

/** Normalizes legacy units into canonical uppercase KG and PAK labels. */
function normalizeUnit(unit: string): string {
  if (unit === "kg") {
    return "KG";
  }
  if (unit === "lít") {
    return "PAK";
  }
  return unit;
}

/** Checks whether an unknown parsed value matches core RestaurantState fields. */
function isValidRestaurantState(value: unknown): value is RestaurantState {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "branches" in value &&
    Array.isArray(value.branches) &&
    "tables" in value &&
    Array.isArray(value.tables) &&
    "menuItems" in value &&
    Array.isArray(value.menuItems) &&
    "ingredients" in value &&
    Array.isArray(value.ingredients) &&
    "orders" in value &&
    Array.isArray(value.orders) &&
    "vouchers" in value &&
    Array.isArray(value.vouchers) &&
    "users" in value &&
    Array.isArray(value.users)
  );
}

/**
 * Stateful OOP service encapsulating business logic, BOM inventory holds,
 * multi-round QR ordering, kitchen progression, payments, and RBAC updates.
 */
export class MockRestaurantService {
  /** Reads current state from localStorage or initializes fresh seed data. */
  public getState(): RestaurantState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseUnknownJson(raw);
        if (isValidRestaurantState(parsed)) {
          const seedState = createSeedState();
          const seedMenu = seedState.menuItems;
          const parsedIds = new Set(parsed.menuItems.map((d) => d.id));
          const mergedMenu: MenuItem[] = parsed.menuItems.map((dish): MenuItem => {
            const seedDish = seedMenu.find((s) => s.id === dish.id);
            const brokenShank = dish.imageUrl?.includes("1603048588665");
            const migratedBom = dish.bom.map((b) => ({
              ...b,
              unit: normalizeUnit(b.unit),
            }));
            return {
              ...dish,
              bom: migratedBom,
              category: seedDish?.category ?? dish.category,
              imageUrl: brokenShank
                ? seedDish?.imageUrl
                : (dish.imageUrl ?? seedDish?.imageUrl),
              badge: dish.badge ?? seedDish?.badge,
            };
          });
          for (const seedDish of seedMenu) {
            if (!parsedIds.has(seedDish.id)) {
              mergedMenu.push(seedDish);
            }
          }
          const parsedIngIds = new Set(parsed.ingredients.map((i) => i.id));
          const mergedIngredients: Ingredient[] = parsed.ingredients.map((ing) => {
            const normalizedUnit = normalizeUnit(ing.unit);
            if (ing.category) {
              return normalizedUnit === ing.unit
                ? ing
                : { ...ing, unit: normalizedUnit };
            }
            const seedMatch = seedState.ingredients.find(
              (s) => s.id === ing.id || s.name === ing.name,
            );
            return seedMatch?.category
              ? { ...ing, unit: normalizedUnit, category: seedMatch.category }
              : { ...ing, unit: normalizedUnit };
          });
          for (const seedIng of seedState.ingredients) {
            if (!parsedIngIds.has(seedIng.id)) {
              mergedIngredients.push(seedIng);
            }
          }
          const migratedUsers = parsed.users.map((u) => {
            if (u.id === "USR-CASHIER" && u.fullName.includes("Thu ngân")) {
              return { ...u, fullName: "Nguyễn Văn An (Phục vụ)" };
            }
            if (u.id === "USR-MANAGER" && u.bitmask === 37) {
              return { ...u, bitmask: 125 };
            }
            return u;
          });
          const migratedActivities = parsed.activities.map((a) =>
            a.source === "Thu ngân" ? { ...a, source: "Phục vụ" } : a,
          );
          const hasSuppliers =
            isArrayRuntime(parsed.suppliers) && parsed.suppliers.length > 0;
          const hasPurchaseOrders = isArrayRuntime(parsed.purchaseOrders);
          const rawPos = hasPurchaseOrders
            ? parsed.purchaseOrders
            : seedState.purchaseOrders;
          const migratedPurchaseOrders = rawPos.map(
            (po): PurchaseOrder => ({
              ...po,
              lines: po.lines.map(
                (line): PurchaseOrderLine => ({
                  ...line,
                  unit: normalizeUnit(line.unit),
                }),
              ),
            }),
          );
          const hasStocktakeHistory = isArrayRuntime(parsed.stocktakeHistory);
          const migratedVouchers = parsed.vouchers.map((v) => {
            const seedMatch = seedState.vouchers.find((s) => s.code === v.code);
            return {
              ...v,
              validFrom: v.validFrom ?? seedMatch?.validFrom ?? "2026-01-01",
              maxDiscountAmount:
                v.maxDiscountAmount !== undefined
                  ? v.maxDiscountAmount
                  : (seedMatch?.maxDiscountAmount ?? null),
              branchId:
                v.branchId !== undefined
                  ? v.branchId
                  : (seedMatch?.branchId ?? null),
              isPublic:
                v.isPublic !== undefined
                  ? v.isPublic
                  : (seedMatch?.isPublic ?? true),
            };
          });
          const hasPrepTemplates = isArrayRuntime(parsed.prepTemplates);
          const hasShelfLifeLabels = isArrayRuntime(parsed.shelfLifeLabels);
          const hasWasteRecords = isArrayRuntime(parsed.wasteRecords);
          const hasReviews = isArrayRuntime(parsed.reviews);
          const hydratedIngredients = mergedIngredients.map((ing) => {
            const seedMatch = seedState.ingredients.find((s) => s.id === ing.id);
            return {
              ...ing,
              primaryExpiryDate:
                ing.primaryExpiryDate ?? seedMatch?.primaryExpiryDate,
              openedShelfLifeHours:
                ing.openedShelfLifeHours ??
                seedMatch?.openedShelfLifeHours ??
                48,
            };
          });
          return {
            ...parsed,
            menuItems: mergedMenu,
            ingredients: hydratedIngredients,
            prepTemplates: hasPrepTemplates
              ? parsed.prepTemplates
              : seedState.prepTemplates,
            shelfLifeLabels: hasShelfLifeLabels
              ? parsed.shelfLifeLabels
              : seedState.shelfLifeLabels,
            reviews: hasReviews ? parsed.reviews : seedState.reviews,
            vouchers: migratedVouchers,
            suppliers: hasSuppliers ? parsed.suppliers : seedState.suppliers,
            purchaseOrders: migratedPurchaseOrders,
            stocktakeHistory: hasStocktakeHistory
              ? parsed.stocktakeHistory
              : seedState.stocktakeHistory,
            wasteRecords: hasWasteRecords
              ? parsed.wasteRecords
              : DEFAULT_WASTE_RECORDS,
            users: migratedUsers,
            activities: migratedActivities,
          };
        }
      }
    } catch {
      // Fallback to seed data when storage is corrupted or unavailable.
    }
    const seed: RestaurantState = {
      ...createSeedState(),
      wasteRecords: DEFAULT_WASTE_RECORDS,
    };
    this.saveState(seed);
    return seed;
  }

  /** Persists state to localStorage. */
  public saveState(state: RestaurantState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode.
    }
  }

  /** Restores all demo tables, orders, stock, and users to initial seed state. */
  public resetDemoData(): RestaurantState {
    const seed = createSeedState();
    this.saveState(seed);
    return seed;
  }

  /** Sets the active restaurant branch id. */
  public setActiveBranch(branchId: string): RestaurantState {
    const current = this.getState();
    const next: RestaurantState = {
      ...current,
      activeBranchId: branchId,
    };
    this.saveState(next);
    return next;
  }

  /** Resolves an active occupied dining table strictly from an opaque QR token. */
  public resolveSessionByQrToken(token: string): ResolvedQrSession | null {
    const clean = token.trim();
    if (clean.length === 0) {
      return null;
    }
    const state = this.getState();
    const session = state.sessions.find((s) => s.qrToken === clean);
    if (!session) {
      return null;
    }
    const table = state.tables.find(
      (t) =>
        t.id === session.tableId &&
        t.status === "OCCUPIED" &&
        t.activeSessionId === session.id,
    );
    if (!table) {
      return null;
    }
    return { table, session };
  }

  /** Opens a new dining session on an available or reserved table. */
  public openTableSession(tableId: string): OperationResult<TableSession> {
    const state = this.getState();
    const target = state.tables.find((t) => t.id === tableId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy bàn đã chọn." };
    }
    if (target.status === "OCCUPIED" && target.activeSessionId !== null) {
      return { ok: false, message: `Bàn ${target.tableNumber} đang có khách.` };
    }
    if (target.status === "OUT_OF_SERVICE") {
      return {
        ok: false,
        message: `Bàn ${target.tableNumber} đang tạm ngưng phục vụ.`,
      };
    }

    const sessionId = `SS-${Math.floor(100 + Math.random() * 900)}`;
    const tokenRand = Math.random().toString(36).slice(2, 10);
    const session: TableSession = {
      id: sessionId,
      qrToken: `hp_${target.tableNumber.toLowerCase()}_${tokenRand}`,
      branchId: target.branchId,
      tableId: target.id,
      openedAt: new Date().toISOString(),
      roundCount: 0,
    };

    const nextTables = state.tables.map((tbl): DiningTable =>
      tbl.id === tableId
        ? { ...tbl, status: "OCCUPIED", activeSessionId: sessionId }
        : tbl,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Phục vụ",
      `Mở phiên phục vụ ${sessionId} cho bàn ${target.tableNumber}.`,
    );

    this.saveState({
      ...state,
      tables: nextTables,
      sessions: [...state.sessions, session],
      activities: nextActivities,
    });

    return {
      ok: true,
      message: `Đã mở bàn ${target.tableNumber} sẵn sàng nhận khách.`,
      data: session,
    };
  }

  /** Closes an active table session after verifying no unpaid/active orders. */
  public closeTableSession(tableId: string): OperationResult<null> {
    const state = this.getState();
    const target = state.tables.find((t) => t.id === tableId);
    if (!target || target.activeSessionId === null) {
      return { ok: false, message: "Bàn hiện chưa mở phiên phục vụ." };
    }

    const sessionId = target.activeSessionId;
    const sessionOrders = state.orders.filter(
      (o) => o.sessionId === sessionId && o.status !== "CANCELLED",
    );
    const hasUnpaid = sessionOrders.some((o) => o.paymentStatus === "UNPAID");
    if (hasUnpaid) {
      return {
        ok: false,
        message: `Bàn ${target.tableNumber} vẫn còn đơn chưa thanh toán.`,
      };
    }
    const hasCooking = sessionOrders.some(
      (o) => o.status === "PENDING_KITCHEN" || o.status === "PREPARING",
    );
    if (hasCooking) {
      return {
        ok: false,
        message: `Bàn ${target.tableNumber} còn món bếp đang chuẩn bị.`,
      };
    }

    const nextTables = state.tables.map((tbl): DiningTable =>
      tbl.id === tableId
        ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
        : tbl,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Phục vụ",
      `Đóng phiên ${sessionId} và trả bàn ${target.tableNumber} về trạng thái trống.`,
    );

    this.saveState({
      ...state,
      tables: nextTables,
      activities: nextActivities,
    });
    return { ok: true, message: `Đã đóng phiên bàn ${target.tableNumber}.` };
  }

  /** Cancels a pre-booked table reservation and returns it to available state. */
  public cancelTableReservation(tableId: string): OperationResult<null> {
    const state = this.getState();
    const target = state.tables.find((t) => t.id === tableId);
    if (!target || target.status !== "RESERVED") {
      return {
        ok: false,
        message: "Bàn này hiện không ở trạng thái đặt trước.",
      };
    }

    const nextTables = state.tables.map((tbl): DiningTable =>
      tbl.id === tableId
        ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
        : tbl,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Phục vụ",
      `Hủy giữ chỗ đặt trước cho bàn ${target.tableNumber}.`,
    );

    this.saveState({
      ...state,
      tables: nextTables,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã hủy đặt trước và trả bàn ${target.tableNumber} về bàn trống.`,
    };
  }

  /** Adds a new dining table to the selected branch. */
  public addDiningTable(
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ): OperationResult<DiningTable> {
    const state = this.getState();
    const cleanCode = tableNumber.trim().toUpperCase();
    if (cleanCode.length === 0) {
      return { ok: false, message: "Vui lòng nhập mã số bàn." };
    }
    const duplicate = state.tables.some(
      (t) => t.branchId === branchId && t.tableNumber === cleanCode,
    );
    if (duplicate) {
      return {
        ok: false,
        message: `Bàn ${cleanCode} đã tồn tại tại chi nhánh này.`,
      };
    }
    const created: DiningTable = {
      id: `TBL-${branchId}-${cleanCode}`,
      branchId,
      tableNumber: cleanCode,
      areaName: areaName.trim() || "Tầng 1",
      capacity: capacity > 0 ? capacity : 4,
      status: "AVAILABLE",
      activeSessionId: null,
    };
    this.saveState({ ...state, tables: [...state.tables, created] });
    return { ok: true, message: `Đã thêm bàn ${cleanCode}.`, data: created };
  }

  /** Updates table number, seating zone, and capacity for Admin governance. */
  public updateDiningTable(
    tableId: string,
    payload: {
      /** Updated visible table number e.g. B07. */
      readonly tableNumber: string;
      /** Updated seating area name e.g. Tầng 1. */
      readonly areaName: string;
      /** Updated seating capacity (> 0). */
      readonly capacity: number;
    },
  ): OperationResult<DiningTable> {
    const state = this.getState();
    const target = state.tables.find((t) => t.id === tableId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy bàn cần cập nhật." };
    }
    const cleanCode = payload.tableNumber.trim().toUpperCase();
    if (cleanCode.length === 0) {
      return { ok: false, message: "Vui lòng nhập mã số bàn." };
    }
    const duplicate = state.tables.some(
      (t) =>
        t.id !== tableId &&
        t.branchId === target.branchId &&
        t.tableNumber === cleanCode,
    );
    if (duplicate) {
      return {
        ok: false,
        message: `Bàn ${cleanCode} đã tồn tại tại chi nhánh này.`,
      };
    }
    const updated: DiningTable = {
      ...target,
      tableNumber: cleanCode,
      areaName: payload.areaName.trim() || target.areaName,
      capacity: payload.capacity > 0 ? Math.round(payload.capacity) : target.capacity,
    };
    const nextTables = state.tables.map((t) =>
      t.id === tableId ? updated : t,
    );
    this.saveState({ ...state, tables: nextTables });
    return { ok: true, message: `Đã cập nhật bàn ${cleanCode}.`, data: updated };
  }

  /** Deletes an unused available table from the branch floor map. */
  public deleteDiningTable(tableId: string): OperationResult<null> {
    const state = this.getState();
    const target = state.tables.find((t) => t.id === tableId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy bàn." };
    }
    if (target.status !== "AVAILABLE" || target.activeSessionId !== null) {
      return {
        ok: false,
        message: "Chỉ xóa được bàn đang trống và chưa có phiên phục vụ.",
      };
    }
    this.saveState({
      ...state,
      tables: state.tables.filter((t) => t.id !== tableId),
    });
    return { ok: true, message: `Đã xóa bàn ${target.tableNumber}.` };
  }

  /** Batch-renames a dining area across all tables belonging to a branch. */
  public renameTableArea(
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ): OperationResult<null> {
    const cleanNew = newAreaName.trim();
    if (cleanNew.length === 0) {
      return { ok: false, message: "Vui lòng nhập tên khu vực mới." };
    }
    const state = this.getState();
    const nextTables = state.tables.map((t) =>
      t.branchId === branchId && t.areaName === oldAreaName
        ? { ...t, areaName: cleanNew }
        : t,
    );
    this.saveState({ ...state, tables: nextTables });
    return {
      ok: true,
      message: `Đã cập nhật khu vực "${oldAreaName}" → "${cleanNew}".`,
    };
  }

  /** Places a new order round, checks BOM stock, holds stock & voucher. */
  public placeOrder(params: PlaceOrderParams): OperationResult<OrderRecord> {
    const state = this.getState();
    if (params.items.length === 0) {
      return { ok: false, message: "Giỏ hàng hiện đang trống." };
    }

    const table = state.tables.find((t) => t.id === params.tableId);
    if (!table) {
      return { ok: false, message: "Không tìm thấy bàn đã chọn." };
    }

    if (table.status !== "OCCUPIED" || table.activeSessionId === null) {
      return {
        ok: false,
        message:
          "Bàn chưa được nhân viên mở phiên phục vụ. " +
          "Vui lòng quét mã QR tại bàn do nhân viên cung cấp.",
      };
    }

    const sessionId = table.activeSessionId;
    const session = state.sessions.find((s) => s.id === sessionId);
    const roundNumber = session ? session.roundCount + 1 : 1;

    const lines: readonly OrderLine[] = params.items.map((item) => ({
      menuItemId: item.menuItemId,
      name: item.name,
      station: item.station,
      modifierName: item.modifierName,
      quantityFactor: item.quantityFactor,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      note: item.note,
    }));

    const bomMap = this.resolveBranchBomMap(
      lines,
      state.menuItems,
      table.branchId,
      state.ingredients,
      state.warehouses,
    );
    for (const [ingId, needed] of bomMap.entries()) {
      const ing = state.ingredients.find((i) => i.id === ingId);
      if (!ing) {
        continue;
      }
      const avail = computeAvailableStock(ing);
      if (avail < needed) {
        return {
          ok: false,
          message: `Kho không đủ ${ing.name} (còn ${avail} ${ing.unit}).`,
        };
      }
    }

    const subtotal = lines.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    const discountEval = this.evaluateVoucher(
      state.vouchers,
      params.voucherCode,
      subtotal,
      table.branchId,
    );
    if (!discountEval.ok) {
      return { ok: false, message: discountEval.message };
    }

    const appliedCode = discountEval.appliedCode;
    const discountAmount = discountEval.discountAmount;
    const finalTotal = Math.max(0, subtotal - discountAmount);
    const orderId = `ORD-${state.orderSequence}`;
    const paymentStatus: PaymentStatus = params.payOnlineNow
      ? "PAID_ONLINE"
      : "UNPAID";
    const receiptId = params.payOnlineNow ? `RCP-${state.orderSequence}` : null;

    const newOrder: OrderRecord = {
      id: orderId,
      branchId: table.branchId,
      tableId: table.id,
      tableNumber: table.tableNumber,
      sessionId,
      roundNumber,
      lines,
      subtotal,
      voucherCode: appliedCode,
      discountAmount,
      finalTotal,
      status: "PENDING_KITCHEN",
      paymentStatus,
      ingredientsPicked: false,
      createdAt: new Date().toISOString(),
      receiptId,
    };

    const nextIngredients = state.ingredients.map((ing): Ingredient => {
      const req = bomMap.get(ing.id) ?? 0;
      if (req <= 0) {
        return ing;
      }
      if (params.payOnlineNow) {
        return {
          ...ing,
          consumedToday: Number((ing.consumedToday + req).toFixed(3)),
        };
      }
      return { ...ing, hold: Number((ing.hold + req).toFixed(3)) };
    });

    const nextVouchers = state.vouchers.map((v): Voucher => {
      if (appliedCode === null || v.code !== appliedCode) {
        return v;
      }
      if (params.payOnlineNow) {
        return { ...v, consumedCount: v.consumedCount + 1 };
      }
      return { ...v, heldCount: v.heldCount + 1 };
    });

    const nextSessions = state.sessions.map((s): TableSession =>
      s.id === sessionId ? { ...s, roundCount: roundNumber } : s,
    );

    const payText = params.payOnlineNow ? "đã thanh toán Online" : "thu sau tại bàn";
    const summaryText =
      `Bàn ${table.tableNumber} gửi đơn #${orderId} ` +
      `(Đợt ${roundNumber}) — ${formatVnd(finalTotal)} (${payText}).`;
    const nextActivities = this.prependActivity(
      state.activities,
      "Khách hàng",
      summaryText,
    );

    this.saveState({
      ...state,
      ingredients: nextIngredients,
      vouchers: nextVouchers,
      sessions: nextSessions,
      orders: [newOrder, ...state.orders],
      activities: nextActivities,
      orderSequence: state.orderSequence + 1,
    });

    return {
      ok: true,
      message: `Đã gửi đơn #${orderId} xuống bếp thành công!`,
      data: newOrder,
    };
  }

  /** Cancels an unpaid pending order and releases inventory hold & voucher hold. */
  public cancelOrder(orderId: string): OperationResult<null> {
    const state = this.getState();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy đơn hàng." };
    }
    if (target.paymentStatus !== "UNPAID") {
      return {
        ok: false,
        message: "Đơn đã thanh toán nên không thể hủy trực tiếp.",
      };
    }
    if (target.status !== "PENDING_KITCHEN") {
      return {
        ok: false,
        message: "Bếp đã nhận chế biến nên không thể hủy đơn này.",
      };
    }

    const bomMap = this.resolveBranchBomMap(
      target.lines,
      state.menuItems,
      target.branchId,
      state.ingredients,
      state.warehouses,
    );
    const nextIngredients = state.ingredients.map((ing): Ingredient => {
      const held = bomMap.get(ing.id) ?? 0;
      if (held <= 0) {
        return ing;
      }
      const nextHold = Math.max(0, Number((ing.hold - held).toFixed(3)));
      return { ...ing, hold: nextHold };
    });

    const nextVouchers = state.vouchers.map((v): Voucher => {
      if (target.voucherCode === null || v.code !== target.voucherCode) {
        return v;
      }
      return {
        ...v,
        heldCount: Math.max(0, v.heldCount - 1),
        releasedCount: v.releasedCount + 1,
      };
    });

    const nextOrders = state.orders.map((o): OrderRecord =>
      o.id === orderId ? { ...o, status: "CANCELLED" } : o,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Khách hàng",
      `Đã hủy đơn #${orderId} (Bàn ${target.tableNumber}) và hoàn nguyên liệu.`,
    );

    this.saveState({
      ...state,
      ingredients: nextIngredients,
      vouchers: nextVouchers,
      orders: nextOrders,
      activities: nextActivities,
    });
    return { ok: true, message: `Đã hủy đơn #${orderId}.` };
  }

  /** Advances a kitchen order along Kanban workflow and confirms BOM pick. */
  public advanceKitchenOrder(orderId: string): OperationResult<OrderRecord> {
    const state = this.getState();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy đơn bếp." };
    }

    let nextStatus: OrderStatus = target.status;
    let actionMsg = "";
    if (target.status === "PENDING_KITCHEN" || target.status === "PREPARING") {
      nextStatus = "SERVED";
      actionMsg = `Bếp đã xuất món đơn #${orderId} ra bàn ${target.tableNumber}.`;
    } else if (target.status === "SERVED") {
      nextStatus = "COMPLETED";
      actionMsg = `Đơn #${orderId} (Bàn ${target.tableNumber}) đã phục vụ xong.`;
    } else {
      return { ok: false, message: "Đơn đã ở trạng thái kết thúc." };
    }

    const updatedLines =
      nextStatus === "SERVED"
        ? target.lines.map((l) => ({ ...l, isReady: true }))
        : target.lines;
    const updated: OrderRecord = {
      ...target,
      lines: updatedLines,
      status: nextStatus,
      ingredientsPicked: true,
    };
    const nextOrders = state.orders.map((o) => (o.id === orderId ? updated : o));
    const nextActivities = this.prependActivity(state.activities, "Bếp", actionMsg);

    this.saveState({
      ...state,
      orders: nextOrders,
      activities: nextActivities,
    });

    return { ok: true, message: actionMsg, data: updated };
  }

  /**
   * Marks a single dish line finished on a KDS ticket (one-way bump-to-clear)
   * and promotes the ticket to SERVED when every dish on the ticket is done.
   */
  public toggleOrderLineReady(
    orderId: string,
    lineIndex: number,
  ): OperationResult<OrderRecord> {
    const state = this.getState();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy phiếu bếp." };
    }
    if (
      target.status === "SERVED" ||
      target.status === "COMPLETED" ||
      target.status === "CANCELLED"
    ) {
      return {
        ok: false,
        message: "Đơn bếp này đã xuất xong hoặc đã hủy.",
      };
    }
    if (lineIndex < 0 || lineIndex >= target.lines.length) {
      return { ok: false, message: "Không tìm thấy món cần cập nhật." };
    }

    let bumped: OrderLine | undefined;
    const nextLines = target.lines.map((line, idx) => {
      if (idx !== lineIndex) {
        return line;
      }
      bumped = { ...line, isReady: true };
      return bumped;
    });
    if (!bumped) {
      return { ok: false, message: "Không tìm thấy món cần cập nhật." };
    }
    const allReady = nextLines.every((l) => l.isReady === true);

    let nextStatus: OrderStatus = target.status;
    if (allReady) {
      nextStatus = "SERVED";
    } else if (target.status === "PENDING_KITCHEN") {
      nextStatus = "PREPARING";
    }

    const updated: OrderRecord = {
      ...target,
      lines: nextLines,
      status: nextStatus,
      ingredientsPicked: true,
    };
    const nextOrders = state.orders.map((o) => (o.id === orderId ? updated : o));

    const msg = allReady
      ? `Đã xong toàn bộ món Bàn ${target.tableNumber} — chuyển sang Chờ mang ra bàn!`
      : `Đã xuất ${bumped.quantity}× ${bumped.name} — ` +
        `báo phục vụ mang ra Bàn ${target.tableNumber}!`;

    const nextActivities = this.prependActivity(state.activities, "Bếp", msg);
    this.saveState({
      ...state,
      orders: nextOrders,
      activities: nextActivities,
    });

    return { ok: true, message: msg, data: updated };
  }

  /** Pays one single unpaid order and converts inventory/voucher holds. */
  public paySingleOrder(
    orderId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
  ): OperationResult<OrderRecord> {
    const state = this.getState();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy đơn hàng." };
    }
    if (target.paymentStatus !== "UNPAID") {
      return { ok: false, message: "Đơn hàng này đã được thanh toán." };
    }
    return this.applyPaymentBatch(state, [target], method);
  }

  /** Pays all unpaid orders belonging to the same dining table session. */
  public paySessionOrders(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): OperationResult<OrderRecord> {
    const state = this.getState();
    const unpaid = state.orders.filter(
      (o) =>
        o.sessionId === sessionId &&
        o.status !== "CANCELLED" &&
        o.paymentStatus === "UNPAID",
    );
    if (unpaid.length === 0) {
      return {
        ok: false,
        message: "Phiên bàn này không có đơn nào đang chờ thanh toán.",
      };
    }
    return this.applyPaymentBatch(state, unpaid, method, voucherCode);
  }

  /**
   * Completes 1-step end-of-meal settlement: pays all unpaid rounds, completes
   * active KDS tickets for that session, and immediately frees the table.
   */
  public settleAndCloseSession(
    sessionId: string,
    method: "PAID_ONLINE" | "PAID_CASH",
    voucherCode: string | null = null,
  ): OperationResult<OrderRecord> {
    const payRes = this.paySessionOrders(sessionId, method, voucherCode);
    if (!payRes.ok) {
      return payRes;
    }

    const updatedState = this.getState();
    const targetTable = updatedState.tables.find(
      (t) => t.activeSessionId === sessionId,
    );

    const nextOrders = updatedState.orders.map((ord): OrderRecord => {
      if (ord.sessionId !== sessionId || ord.status === "CANCELLED") {
        return ord;
      }
      if (
        ord.status === "PENDING_KITCHEN" ||
        ord.status === "PREPARING" ||
        ord.status === "SERVED"
      ) {
        return { ...ord, status: "COMPLETED" };
      }
      return ord;
    });

    const nextTables = updatedState.tables.map((tbl): DiningTable =>
      tbl.activeSessionId === sessionId
        ? { ...tbl, status: "AVAILABLE", activeSessionId: null }
        : tbl,
    );

    const tableLabel = targetTable ? targetTable.tableNumber : sessionId;
    const nextActivities = this.prependActivity(
      updatedState.activities,
      "Phục vụ",
      `Hoàn tất thanh toán & trả bàn ${tableLabel} về trạng thái trống.`,
    );

    this.saveState({
      ...updatedState,
      orders: nextOrders,
      tables: nextTables,
      activities: nextActivities,
    });

    return {
      ...payRes,
      message: `${payRes.message} Bàn ${tableLabel} đã sẵn sàng đón khách.`,
    };
  }

  /** Creates a table service call notification sent to POS & Dashboard feed. */
  public createServiceCall(
    branchId: string,
    tableNumber: string,
    requestType: string,
  ): OperationResult<null> {
    const state = this.getState();
    const callId = `CALL-${Math.floor(100 + Math.random() * 900)}`;
    const nextCalls = [
      {
        id: callId,
        branchId,
        tableNumber,
        requestType,
        createdAt: new Date().toISOString(),
        resolved: false,
      },
      ...state.serviceCalls,
    ];
    const nextActivities = this.prependActivity(
      state.activities,
      `Bàn ${tableNumber}`,
      `Yêu cầu hỗ trợ: ${requestType}.`,
    );
    this.saveState({
      ...state,
      serviceCalls: nextCalls,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã gửi yêu cầu "${requestType}" tới nhân viên phục vụ.`,
    };
  }

  /** Marks a customer table service call as resolved by staff. */
  public resolveServiceCall(callId: string): void {
    const state = this.getState();
    const nextCalls = state.serviceCalls.map((c) =>
      c.id === callId ? { ...c, resolved: true } : c,
    );
    this.saveState({ ...state, serviceCalls: nextCalls });
  }

  /** Toggles menu item availability on/off immediately. */
  public toggleMenuItemAvailability(menuId: string): void {
    const state = this.getState();
    const target = state.menuItems.find((m) => m.id === menuId);
    const nextItems = state.menuItems.map((m) =>
      m.id === menuId ? { ...m, isAvailable: !m.isAvailable } : m,
    );
    const label = target && target.isAvailable ? "tạm hết" : "đang bán";
    const nextActivities = target
      ? this.prependActivity(
          state.activities,
          "Quản lý",
          `Cập nhật món "${target.name}" sang trạng thái ${label}.`,
        )
      : state.activities;
    this.saveState({
      ...state,
      menuItems: nextItems,
      activities: nextActivities,
    });
  }

  /** Creates or updates a hotpot menu dish. */
  public upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): OperationResult<MenuItem> {
    const state = this.getState();
    const cleanName = payload.name.trim();
    if (cleanName.length === 0 || payload.price < 0) {
      return { ok: false, message: "Tên món và giá bán phải hợp lệ." };
    }
    const duplicateDish = state.menuItems.some(
      (m) =>
        m.id !== payload.id &&
        m.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    if (duplicateDish) {
      return {
        ok: false,
        message: `Món "${cleanName}" đã tồn tại trong thực đơn.`,
      };
    }

    const cleanImage = payload.imageUrl?.trim() || undefined;

    if (payload.id) {
      let updated: MenuItem | undefined;
      const nextMenu = state.menuItems.map((m): MenuItem => {
        if (m.id !== payload.id) {
          return m;
        }
        updated = {
          ...m,
          name: cleanName,
          category: payload.category,
          station: payload.station,
          price: payload.price,
          description: payload.description.trim(),
          imageUrl: cleanImage,
          badge: payload.badge,
        };
        return updated;
      });
      this.saveState({ ...state, menuItems: nextMenu });
      return {
        ok: true,
        message: `Đã cập nhật món "${cleanName}".`,
        data: updated,
      };
    }

    const newItem: MenuItem = {
      id: `MENU-${Math.floor(100 + Math.random() * 900)}`,
      category: payload.category,
      station: payload.station,
      name: cleanName,
      description: payload.description.trim() || "Món lẩu đặc biệt tại nhà hàng.",
      price: payload.price,
      isAvailable: true,
      imageUrl: cleanImage,
      badge: payload.badge,
      modifiers: [
        { id: "MOD-1", name: "Tiêu chuẩn", quantityFactor: 1, additionalPrice: 0 },
        {
          id: "MOD-2",
          name: "Phần lớn",
          quantityFactor: 1.4,
          additionalPrice: 45000,
        },
      ],
      bom: [],
    };
    this.saveState({
      ...state,
      menuItems: [...state.menuItems, newItem],
    });
    return { ok: true, message: `Đã thêm món "${cleanName}".`, data: newItem };
  }

  /** Updates BOM ingredients, optional SOP steps & portion modifiers for a dish. */
  public updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ): OperationResult<null> {
    const state = this.getState();
    const cleanedSteps = recipeSteps
      ?.map((s) => s.trim())
      .filter((s) => s.length > 0);
    const nextMenu = state.menuItems.map((m) =>
      m.id === menuId
        ? {
            ...m,
            bom,
            ...(recipeSteps !== undefined ? { recipeSteps: cleanedSteps } : {}),
            ...(modifiers !== undefined ? { modifiers } : {}),
          }
        : m,
    );
    this.saveState({ ...state, menuItems: nextMenu });
    return {
      ok: true,
      message: "Đã cập nhật công thức & định mức nguyên liệu (BOM).",
    };
  }

  /** Adds a new restaurant branch along with default cold & dry warehouses. */
  public addBranch(
    name: string,
    address: string,
    phone: string,
  ): OperationResult<Branch> {
    const state = this.getState();
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      return { ok: false, message: "Vui lòng nhập tên chi nhánh." };
    }
    const created: Branch = {
      id: `CN-${Math.floor(10 + Math.random() * 89)}`,
      name: cleanName,
      address: address.trim(),
      phone: phone.trim(),
      isActive: true,
    };
    const whSuffix = Math.floor(100 + Math.random() * 900);
    const defaultCold: Warehouse = {
      id: `WH-${whSuffix}-COLD`,
      branchId: created.id,
      name: `Kho lạnh — ${cleanName}`,
      storageType: "Kho lạnh bảo quản thịt & hải sản",
    };
    const defaultDry: Warehouse = {
      id: `WH-${whSuffix}-DRY`,
      branchId: created.id,
      name: `Kho khô — ${cleanName}`,
      storageType: "Kho khô & gia vị lẩu",
    };
    this.saveState({
      ...state,
      branches: [...state.branches, created],
      warehouses: [...state.warehouses, defaultCold, defaultDry],
    });
    return { ok: true, message: `Đã thêm chi nhánh ${created.name}.`, data: created };
  }

  /** Adds a new inventory ingredient or warehouse batch intake. */
  public receiveStockBatch(
    ingredientId: string,
    addedQuantity: number,
  ): OperationResult<null> {
    if (addedQuantity <= 0) {
      return { ok: false, message: "Số lượng nhập lô phải lớn hơn 0." };
    }
    const state = this.getState();
    const target = state.ingredients.find((i) => i.id === ingredientId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy nguyên liệu." };
    }
    const nextIngredients = state.ingredients.map((i) =>
      i.id === ingredientId
        ? { ...i, physical: Number((i.physical + addedQuantity).toFixed(3)) }
        : i,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Kho",
      `Nhập thêm ${addedQuantity} ${target.unit} "${target.name}".`,
    );
    this.saveState({
      ...state,
      ingredients: nextIngredients,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã nhập kho ${addedQuantity} ${target.unit} ${target.name}.`,
    };
  }

  /** Adds a brand new inventory ingredient. */
  public addIngredient(
    payload: AddIngredientPayload,
  ): OperationResult<Ingredient> {
    const state = this.getState();
    const cleanName = payload.name.trim();
    if (cleanName.length === 0) {
      return { ok: false, message: "Vui lòng nhập tên nguyên liệu." };
    }
    const targetWh = state.warehouses.find((w) => w.id === payload.warehouseId);
    const branchWhIds = new Set(
      targetWh
        ? state.warehouses
            .filter((w) => w.branchId === targetWh.branchId)
            .map((w) => w.id)
        : [payload.warehouseId],
    );
    const duplicateIng = state.ingredients.some(
      (i) =>
        branchWhIds.has(i.warehouseId) &&
        i.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    if (duplicateIng) {
      return {
        ok: false,
        message: `Nguyên liệu "${cleanName}" đã tồn tại trong kho chi nhánh.`,
      };
    }
    const created: Ingredient = {
      id: `ING-${Math.floor(100 + Math.random() * 900)}`,
      warehouseId: payload.warehouseId,
      name: cleanName,
      category: payload.category?.trim() || "Khác",
      unit: payload.unit.trim() || "KG",
      physical: Math.max(0, payload.physical),
      hold: 0,
      consumedToday: 0,
      minThreshold: Math.max(0, payload.minThreshold),
      primaryExpiryDate: payload.primaryExpiryDate?.trim() || undefined,
      openedShelfLifeHours:
        payload.openedShelfLifeHours !== undefined &&
        payload.openedShelfLifeHours > 0
          ? payload.openedShelfLifeHours
          : 48,
    };
    this.saveState({
      ...state,
      ingredients: [...state.ingredients, created],
    });
    return { ok: true, message: `Đã thêm nguyên liệu "${cleanName}".`, data: created };
  }

  /** Adds a storage warehouse. */
  public addWarehouse(
    branchId: string,
    name: string,
    storageType: string,
  ): OperationResult<Warehouse> {
    const state = this.getState();
    if (name.trim().length === 0) {
      return { ok: false, message: "Vui lòng nhập tên kho lưu trữ." };
    }
    const created: Warehouse = {
      id: `WH-${Math.floor(100 + Math.random() * 900)}`,
      branchId,
      name: name.trim(),
      storageType: storageType.trim() || "Kho tổng hợp",
    };
    this.saveState({ ...state, warehouses: [...state.warehouses, created] });
    return { ok: true, message: `Đã thêm kho "${created.name}".`, data: created };
  }

  /** Registers a new signed supplier for procurement & stock intake. */
  public addSupplier(payload: AddSupplierPayload): OperationResult<Supplier> {
    const state = this.getState();
    const cleanName = payload.name.trim();
    const cleanPhone = payload.phone.trim();
    if (cleanName.length === 0) {
      return { ok: false, message: "Vui lòng nhập tên nhà cung cấp." };
    }
    if (cleanPhone.length < 8) {
      return { ok: false, message: "Số điện thoại nhà cung cấp chưa hợp lệ." };
    }
    const created: Supplier = {
      id: `SUP-${Math.floor(10 + Math.random() * 89)}`,
      name: cleanName,
      phone: cleanPhone,
      category: payload.category.trim() || "Nguyên liệu thực phẩm",
      contractCode: payload.contractCode.trim().toUpperCase() || "HD-2026",
      isActive: true,
    };
    const nextActivities = this.prependActivity(
      state.activities,
      "Quản lý Kho",
      `Ký kết thêm nhà cung cấp "${cleanName}" (${created.contractCode}).`,
    );
    this.saveState({
      ...state,
      suppliers: [...state.suppliers, created],
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã lưu nhà cung cấp "${cleanName}".`,
      data: created,
    };
  }

  /**
   * Creates a new supplier purchase order in PENDING status without modifying
   * physical stock until actual delivery is counted and posted.
   */
  public createPurchaseOrder(
    payload: CreatePurchaseOrderPayload,
  ): OperationResult<PurchaseOrder> {
    const state = this.getState();
    const supplier = state.suppliers.find((s) => s.id === payload.supplierId);
    if (!supplier) {
      return { ok: false, message: "Vui lòng chọn nhà cung cấp đã ký kết." };
    }
    if (!payload.orderDate || !payload.expectedDate) {
      return {
        ok: false,
        message: "Vui lòng chọn ngày đặt hàng và ngày giao dự kiến.",
      };
    }
    if (payload.lines.length === 0) {
      return { ok: false, message: "Phiếu đặt hàng phải có ít nhất 1 mặt hàng." };
    }

    const poLines: PurchaseOrderLine[] = [];
    for (const line of payload.lines) {
      const ing = state.ingredients.find((i) => i.id === line.ingredientId);
      if (!ing) {
        return { ok: false, message: "Có nguyên liệu không hợp lệ trong phiếu đặt." };
      }
      if (line.orderedQty <= 0) {
        return {
          ok: false,
          message: `Số lượng đặt cho "${ing.name}" phải lớn hơn 0.`,
        };
      }
      if (line.unitCost < 0) {
        return { ok: false, message: "Đơn giá nhập không được âm." };
      }
      poLines.push({
        ingredientId: ing.id,
        ingredientName: ing.name,
        unit: ing.unit,
        orderedQty: Number(line.orderedQty.toFixed(3)),
        receivedQty: 0,
        unitCost: Math.round(line.unitCost),
      });
    }

    const year = new Date().getFullYear();
    const poCode = `PO-${year}-${Math.floor(100 + Math.random() * 900)}`;
    const created: PurchaseOrder = {
      id: poCode,
      branchId: payload.branchId,
      supplierId: supplier.id,
      supplierName: supplier.name,
      orderDate: payload.orderDate,
      expectedDate: payload.expectedDate,
      receivedAt: null,
      status: "PENDING",
      note: payload.note.trim(),
      lines: poLines,
    };

    const nextActivities = this.prependActivity(
      state.activities,
      "Mua hàng & Kho",
      `Lập phiếu đặt ${poCode} gửi ${supplier.name} (${poLines.length} mặt hàng).`,
    );
    this.saveState({
      ...state,
      purchaseOrders: [created, ...state.purchaseOrders],
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã tạo phiếu đặt hàng ${poCode} — đang chờ nhà cung cấp giao.`,
      data: created,
    };
  }

  /**
   * Records actual hand-counted delivery quantities on a PENDING purchase order,
   * adds received amounts to physical warehouse stock, and posts the receipt.
   */
  public receivePurchaseOrder(
    poId: string,
    receivedMap: ReadonlyMap<string, number>,
    expiryDatesMap?: ReadonlyMap<string, string>,
  ): OperationResult<PurchaseOrder> {
    const state = this.getState();
    const targetPo = state.purchaseOrders.find((p) => p.id === poId);
    if (!targetPo) {
      return { ok: false, message: "Không tìm thấy phiếu đặt hàng." };
    }
    if (targetPo.status !== "PENDING") {
      return { ok: false, message: "Phiếu này đã được nhập kho hoặc đã hủy." };
    }

    const updatedLines: PurchaseOrderLine[] = [];
    const addByIngredient = new Map<string, number>();
    for (const line of targetPo.lines) {
      const counted = receivedMap.get(line.ingredientId);
      if (counted === undefined || Number.isNaN(counted) || counted < 0) {
        return {
          ok: false,
          message: `Vui lòng nhập số đếm thực nhận hợp lệ cho "${line.ingredientName}".`,
        };
      }
      const normalized = Number(counted.toFixed(3));
      updatedLines.push({ ...line, receivedQty: normalized });
      addByIngredient.set(
        line.ingredientId,
        (addByIngredient.get(line.ingredientId) ?? 0) + normalized,
      );
    }

    const nextIngredients = state.ingredients.map((ing): Ingredient => {
      const added = addByIngredient.get(ing.id) ?? 0;
      const newExpiry = expiryDatesMap?.get(ing.id)?.trim() ?? "";
      if (added <= 0 && newExpiry.length === 0) {
        return ing;
      }
      return {
        ...ing,
        physical: Number((ing.physical + added).toFixed(3)),
        primaryExpiryDate:
          newExpiry.length > 0 ? newExpiry : ing.primaryExpiryDate,
      };
    });

    const postedPo: PurchaseOrder = {
      ...targetPo,
      status: "RECEIVED",
      receivedAt: new Date().toISOString(),
      lines: updatedLines,
    };
    const nextOrders = state.purchaseOrders.map((p) =>
      p.id === poId ? postedPo : p,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Quản lý Kho",
      `Đã kiểm đếm & post nhập kho phiếu ${poId} từ ${targetPo.supplierName}.`,
    );

    this.saveState({
      ...state,
      ingredients: nextIngredients,
      purchaseOrders: nextOrders,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã kiểm đếm & cộng tồn kho từ phiếu ${poId} thành công!`,
      data: postedPo,
    };
  }

  /** Cancels an active PENDING supplier purchase order. */
  public cancelPurchaseOrder(poId: string): OperationResult<null> {
    const state = this.getState();
    const targetPo = state.purchaseOrders.find((p) => p.id === poId);
    if (!targetPo || targetPo.status !== "PENDING") {
      return { ok: false, message: "Chỉ hủy được phiếu đang chờ giao hàng." };
    }
    const nextOrders = state.purchaseOrders.map(
      (p): PurchaseOrder =>
        p.id === poId ? { ...p, status: "CANCELLED" } : p,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Mua hàng & Kho",
      `Đã hủy phiếu đặt hàng ${poId}.`,
    );
    this.saveState({
      ...state,
      purchaseOrders: nextOrders,
      activities: nextActivities,
    });
    return { ok: true, message: `Đã hủy phiếu đặt hàng ${poId}.` };
  }

  /**
   * Deducts physical inventory for a branch at end of day, resets daily
   * consumption, and saves a permanent StocktakeRecord report to storage.
   */
  public finalizeEndOfDayStocktake(
    countedMap: Map<string, number>,
    branchId?: string,
    closedBy?: string,
  ): OperationResult<StocktakeRecord | null> {
    const state = this.getState();
    const targetBranchId = branchId ?? state.activeBranchId;
    const branchName =
      state.branches.find((b) => b.id === targetBranchId)?.name ??
      targetBranchId;
    const occupiedAtBranch = state.tables.filter(
      (t) => t.branchId === targetBranchId && t.status === "OCCUPIED",
    ).length;
    if (occupiedAtBranch > 0) {
      return {
        ok: false,
        message:
          `${branchName} còn ${occupiedAtBranch} bàn đang phục vụ. ` +
          "Vui lòng thanh toán và đóng hết bàn trước khi chốt kiểm kê cuối ngày.",
      };
    }

    const branchWhIds = new Set(
      state.warehouses
        .filter((w) => w.branchId === targetBranchId)
        .map((w) => w.id),
    );

    let totalItems = 0;
    let discrepancyCount = 0;
    const varianceLabels: string[] = [];

    const nextIngredients = state.ingredients.map((ing): Ingredient => {
      if (!branchWhIds.has(ing.warehouseId)) {
        return ing;
      }
      totalItems += 1;
      const customCount = countedMap.get(ing.id);
      const expectedAfterConsume = Math.max(
        0,
        Number((ing.physical - ing.consumedToday).toFixed(3)),
      );
      const finalPhysical =
        customCount !== undefined && customCount >= 0
          ? Number(customCount.toFixed(3))
          : expectedAfterConsume;
      const diff = Number((finalPhysical - expectedAfterConsume).toFixed(3));
      if (Math.abs(diff) > 0) {
        discrepancyCount += 1;
        const sign = diff > 0 ? "+" : "";
        varianceLabels.push(`${ing.name} (${sign}${diff} ${ing.unit})`);
      }
      return {
        ...ing,
        physical: finalPhysical,
        consumedToday: 0,
      };
    });

    const preview = varianceLabels.slice(0, 3).join(", ");
    const suffix = varianceLabels.length > 3 ? "..." : "";
    const summary =
      discrepancyCount === 0
        ? "Khớp 100% tồn kho lý thuyết."
        : `Lệch ${discrepancyCount} mặt hàng: ${preview}${suffix}.`;

    const auditRecord: StocktakeRecord = {
      id: `KK-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: targetBranchId,
      closedAt: new Date().toISOString(),
      closedBy: closedBy?.trim() || "Quản lý chi nhánh",
      totalItems,
      discrepancyCount,
      summary,
    };

    const nextActivities = this.prependActivity(
      state.activities,
      "Quản lý Kho",
      `Chốt báo cáo kiểm kê ${auditRecord.id} (${branchName}): ${summary}`,
    );
    this.saveState({
      ...state,
      ingredients: nextIngredients,
      stocktakeHistory: [auditRecord, ...state.stocktakeHistory],
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã chốt & lưu báo cáo kiểm kê ${auditRecord.id} cho ${branchName}!`,
      data: auditRecord,
    };
  }

  /** Creates a new promotional voucher campaign. */
  public createVoucher(payload: CreateVoucherPayload): OperationResult<Voucher> {
    return this.upsertVoucher(payload);
  }

  /** Creates or updates a promotional voucher campaign with full validation. */
  public upsertVoucher(payload: CreateVoucherPayload): OperationResult<Voucher> {
    const state = this.getState();
    const code = payload.code.trim().toUpperCase();
    if (code.length < 3) {
      return { ok: false, message: "Mã ưu đãi tối thiểu 3 ký tự." };
    }
    if (payload.discountValue <= 0) {
      return { ok: false, message: "Giá trị giảm phải lớn hơn 0." };
    }
    if (payload.discountType === "PERCENT" && payload.discountValue > 100) {
      return { ok: false, message: "Mức giảm phần trăm tối đa 100%." };
    }
    const validFrom = payload.validFrom?.trim() || "";
    const validUntil = payload.validUntil.trim();
    if (validFrom.length > 0 && validUntil.length > 0 && validFrom > validUntil) {
      return {
        ok: false,
        message: "Ngày bắt đầu không được lớn hơn ngày kết thúc.",
      };
    }

    const cleanMaxCap =
      payload.discountType === "PERCENT" &&
      payload.maxDiscountAmount !== undefined &&
      payload.maxDiscountAmount !== null &&
      payload.maxDiscountAmount > 0
        ? Math.round(payload.maxDiscountAmount)
        : null;
    const cleanBranch =
      payload.branchId && payload.branchId !== "ALL" ? payload.branchId : null;
    const isPublic = payload.isPublic !== false;

    if (payload.originalCode) {
      const orig = payload.originalCode.trim().toUpperCase();
      if (
        code !== orig &&
        state.vouchers.some((v) => v.code === code)
      ) {
        return { ok: false, message: `Mã ${code} đã tồn tại.` };
      }
      let updated: Voucher | undefined;
      const nextVouchers = state.vouchers.map((v): Voucher => {
        if (v.code !== orig) {
          return v;
        }
        updated = {
          ...v,
          code,
          campaignName: payload.campaignName.trim() || v.campaignName,
          discountType: payload.discountType,
          discountValue: payload.discountValue,
          maxDiscountAmount: cleanMaxCap,
          minOrderAmount: Math.max(0, payload.minOrderAmount),
          usageLimit: Math.max(
            v.heldCount + v.consumedCount,
            Math.max(1, payload.usageLimit),
          ),
          validFrom: validFrom || v.validFrom,
          validUntil: validUntil || v.validUntil,
          branchId: cleanBranch,
          isPublic,
        };
        return updated;
      });
      this.saveState({ ...state, vouchers: nextVouchers });
      return {
        ok: true,
        message: `Đã cập nhật chiến dịch ${code}.`,
        data: updated,
      };
    }

    if (state.vouchers.some((v) => v.code === code)) {
      return { ok: false, message: `Mã ${code} đã tồn tại.` };
    }
    const created: Voucher = {
      code,
      campaignName: payload.campaignName.trim() || "Chiến dịch ưu đãi",
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      maxDiscountAmount: cleanMaxCap,
      minOrderAmount: Math.max(0, payload.minOrderAmount),
      usageLimit: Math.max(1, payload.usageLimit),
      heldCount: 0,
      consumedCount: 0,
      releasedCount: 0,
      validFrom: validFrom || new Date().toISOString().slice(0, 10),
      validUntil: validUntil || "2026-12-31",
      branchId: cleanBranch,
      isPublic,
      isActive: true,
    };
    this.saveState({ ...state, vouchers: [created, ...state.vouchers] });
    return { ok: true, message: `Đã phát hành mã ưu đãi ${code}.`, data: created };
  }

  /** Deletes an unused voucher (blocks deletion if already redeemed/held). */
  public deleteVoucher(code: string): OperationResult<null> {
    const state = this.getState();
    const target = state.vouchers.find((v) => v.code === code);
    if (!target) {
      return { ok: false, message: "Không tìm thấy mã ưu đãi." };
    }
    if (target.consumedCount > 0 || target.heldCount > 0) {
      return {
        ok: false,
        message:
          `Mã ${code} đã phát sinh lượt sử dụng — vui lòng dùng công tắc ` +
          "tạm tắt để giữ lịch sử đối soát.",
      };
    }
    const nextVouchers = state.vouchers.filter((v) => v.code !== code);
    this.saveState({ ...state, vouchers: nextVouchers });
    return { ok: true, message: `Đã xóa mã ưu đãi ${code}.` };
  }

  /** Toggles voucher activation switch. */
  public toggleVoucher(code: string): void {
    const state = this.getState();
    const nextVouchers = state.vouchers.map((v) =>
      v.code === code ? { ...v, isActive: !v.isActive } : v,
    );
    this.saveState({ ...state, vouchers: nextVouchers });
  }

  /** Creates a new user account with default bitmask for chosen role. */
  public createUserAccount(
    payload: CreateUserPayload,
  ): OperationResult<UserAccount> {
    const state = this.getState();
    const email = payload.email.trim().toLowerCase();
    if (email.length === 0 || payload.fullName.trim().length === 0) {
      return { ok: false, message: "Họ tên và email không được để trống." };
    }
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, message: "Email này đã được sử dụng." };
    }
    const created: UserAccount = {
      id: `USR-${Math.floor(100 + Math.random() * 900)}`,
      email,
      phone: payload.phone.trim(),
      fullName: payload.fullName.trim(),
      role: payload.role,
      bitmask: payload.bitmask,
      status: "ACTIVE",
    };
    this.saveState({ ...state, users: [...state.users, created] });
    return {
      ok: true,
      message: `Đã tạo tài khoản cho ${created.fullName}.`,
      data: created,
    };
  }

  /** Updates a user's bitmask permissions and active/locked status. */
  public updateUserRbac(
    userId: string,
    role: UserRole,
    bitmask: number,
    status: AccountStatus,
  ): OperationResult<null> {
    const state = this.getState();
    const target = state.users.find((u) => u.id === userId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy người dùng." };
    }
    const nextUsers = state.users.map((u) =>
      u.id === userId ? { ...u, role, bitmask, status } : u,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Quản trị HTTT",
      `Cập nhật phân quyền (Bitmask ${bitmask}) cho ${target.fullName}.`,
    );
    this.saveState({
      ...state,
      users: nextUsers,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã lưu phân quyền cho ${target.fullName}.`,
    };
  }

  /** Deletes a non-self user account while preserving at least one ADMIN. */
  public deleteUserAccount(
    userId: string,
    actorUserId: string,
  ): OperationResult<null> {
    if (userId === actorUserId) {
      return {
        ok: false,
        message: "Không thể tự xóa tài khoản đang đăng nhập.",
      };
    }
    const state = this.getState();
    const target = state.users.find((u) => u.id === userId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy người dùng." };
    }
    if (target.role === "ADMIN") {
      const adminCount = state.users.filter((u) => u.role === "ADMIN").length;
      if (adminCount <= 1) {
        return {
          ok: false,
          message: "Hệ thống phải giữ tối thiểu 1 tài khoản Quản trị HTTT.",
        };
      }
    }
    this.saveState({
      ...state,
      users: state.users.filter((u) => u.id !== userId),
      activities: this.prependActivity(
        state.activities,
        "Quản trị HTTT",
        `Đã xóa tài khoản ${target.fullName} (${target.email}).`,
      ),
    });
    return {
      ok: true,
      message: `Đã xóa tài khoản "${target.fullName}".`,
    };
  }

  /** Evaluates voucher eligibility, date/branch scope, and capped discount. */
  public evaluateVoucher(
    vouchers: readonly Voucher[],
    code: string | null,
    subtotal: number,
    branchId?: string,
  ): VoucherEvalResult {
    if (code === null || code.trim().length === 0) {
      return { ok: true, message: "", appliedCode: null, discountAmount: 0 };
    }
    const clean = code.trim().toUpperCase();
    const voucher = vouchers.find((v) => v.code === clean);
    if (!voucher || !voucher.isActive) {
      return {
        ok: false,
        message: "Mã khuyến mãi không tồn tại hoặc đã ngừng áp dụng.",
        appliedCode: null,
        discountAmount: 0,
      };
    }
    const todayYmd = new Date().toISOString().slice(0, 10);
    if (voucher.validFrom && todayYmd < voucher.validFrom) {
      return {
        ok: false,
        message: `Mã ${clean} chưa tới thời gian áp dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (todayYmd > voucher.validUntil) {
      return {
        ok: false,
        message: `Mã ${clean} đã hết hạn sử dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (voucher.branchId && branchId && voucher.branchId !== branchId) {
      return {
        ok: false,
        message: `Mã ${clean} không áp dụng tại chi nhánh hiện tại.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (voucher.heldCount + voucher.consumedCount >= voucher.usageLimit) {
      return {
        ok: false,
        message: `Mã ${clean} đã hết lượt sử dụng.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    if (subtotal < voucher.minOrderAmount) {
      return {
        ok: false,
        message: `Mã ${clean} áp dụng cho đơn từ ${formatVnd(voucher.minOrderAmount)}.`,
        appliedCode: null,
        discountAmount: 0,
      };
    }
    const uncappedDiscount =
      voucher.discountType === "PERCENT"
        ? (subtotal * voucher.discountValue) / 100
        : voucher.discountValue;
    const cappedByVoucher =
      voucher.discountType === "PERCENT" &&
      voucher.maxDiscountAmount !== undefined &&
      voucher.maxDiscountAmount !== null &&
      voucher.maxDiscountAmount > 0
        ? Math.min(uncappedDiscount, voucher.maxDiscountAmount)
        : uncappedDiscount;
    return {
      ok: true,
      message: `Đã áp dụng mã ${clean}.`,
      appliedCode: clean,
      discountAmount: Math.min(subtotal, Math.round(cappedByVoucher)),
    };
  }

  /** Aggregates BOM quantities required across order lines using Map safely. */
  public computeBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
  ): Map<string, number> {
    const totals = new Map<string, number>();
    for (const line of lines) {
      const dish = menuItems.find((m) => m.id === line.menuItemId);
      if (!dish) {
        continue;
      }
      for (const bom of dish.bom) {
        const needed = bom.baseQuantity * line.quantityFactor * line.quantity;
        const prev = totals.get(bom.ingredientId) ?? 0;
        totals.set(bom.ingredientId, Number((prev + needed).toFixed(3)));
      }
    }
    return totals;
  }

  /** Remaps global BOM ingredient IDs to the target branch's local warehouses. */
  private resolveBranchBomMap(
    lines: readonly OrderLine[],
    menuItems: readonly MenuItem[],
    branchId: string,
    ingredients: readonly Ingredient[],
    warehouses: readonly Warehouse[],
  ): Map<string, number> {
    const baseMap = this.computeBomMap(lines, menuItems);
    const branchWhIds = new Set(
      warehouses.filter((w) => w.branchId === branchId).map((w) => w.id),
    );
    const resolved = new Map<string, number>();

    for (const [baseId, qty] of baseMap.entries()) {
      const baseIng = ingredients.find((i) => i.id === baseId);
      let targetId = baseId;
      if (baseIng && !branchWhIds.has(baseIng.warehouseId)) {
        const localIng = ingredients.find(
          (i) => branchWhIds.has(i.warehouseId) && i.name === baseIng.name,
        );
        if (localIng) {
          targetId = localIng.id;
        }
      }
      const prev = resolved.get(targetId) ?? 0;
      resolved.set(targetId, Number((prev + qty).toFixed(3)));
    }
    return resolved;
  }

  /** Marks orders as paid, applies session voucher, and updates BOM/voucher counts. */
  private applyPaymentBatch(
    state: RestaurantState,
    targets: readonly OrderRecord[],
    method: "PAID_ONLINE" | "PAID_CASH",
    sessionVoucherCode: string | null = null,
  ): OperationResult<OrderRecord> {
    const rawUnpaidTotal = targets.reduce((acc, o) => acc + o.finalTotal, 0);
    const sessionEval = this.evaluateVoucher(
      state.vouchers,
      sessionVoucherCode,
      rawUnpaidTotal,
      targets[0]?.branchId,
    );
    if (!sessionEval.ok) {
      return { ok: false, message: sessionEval.message };
    }

    const appliedSessionCode = sessionEval.appliedCode;
    let remainingDiscount = sessionEval.discountAmount;
    const receiptId = `RCP-${Math.floor(1000 + Math.random() * 9000)}`;
    const allLines: OrderLine[] = [];
    const updatedById = new Map<string, OrderRecord>();
    const heldReleaseMap = new Map<string, number>();
    const consumedAddMap = new Map<string, number>();
    let totalPaid = 0;

    for (const ord of targets) {
      const extraDiscount = Math.min(ord.finalTotal, remainingDiscount);
      remainingDiscount -= extraDiscount;

      const updatedFinal = Math.max(0, ord.finalTotal - extraDiscount);
      totalPaid += updatedFinal;

      for (const l of ord.lines) {
        allLines.push(l);
      }
      if (ord.voucherCode !== null) {
        heldReleaseMap.set(
          ord.voucherCode,
          (heldReleaseMap.get(ord.voucherCode) ?? 0) + 1,
        );
        consumedAddMap.set(
          ord.voucherCode,
          (consumedAddMap.get(ord.voucherCode) ?? 0) + 1,
        );
      }

      const nextVoucherCode =
        ord.voucherCode ?? (extraDiscount > 0 ? appliedSessionCode : null);
      updatedById.set(ord.id, {
        ...ord,
        discountAmount: ord.discountAmount + extraDiscount,
        finalTotal: updatedFinal,
        voucherCode: nextVoucherCode,
        paymentStatus: method,
        receiptId,
      });
    }

    if (appliedSessionCode !== null && sessionEval.discountAmount > 0) {
      consumedAddMap.set(
        appliedSessionCode,
        (consumedAddMap.get(appliedSessionCode) ?? 0) + 1,
      );
    }

    const bomMap = this.resolveBranchBomMap(
      allLines,
      state.menuItems,
      targets[0].branchId,
      state.ingredients,
      state.warehouses,
    );
    const nextIngredients = state.ingredients.map((ing): Ingredient => {
      const qty = bomMap.get(ing.id) ?? 0;
      if (qty <= 0) {
        return ing;
      }
      return {
        ...ing,
        hold: Math.max(0, Number((ing.hold - qty).toFixed(3))),
        consumedToday: Number((ing.consumedToday + qty).toFixed(3)),
      };
    });

    const nextVouchers = state.vouchers.map((v): Voucher => {
      const heldRel = heldReleaseMap.get(v.code) ?? 0;
      const consAdd = consumedAddMap.get(v.code) ?? 0;
      if (heldRel <= 0 && consAdd <= 0) {
        return v;
      }
      return {
        ...v,
        heldCount: Math.max(0, v.heldCount - heldRel),
        consumedCount: v.consumedCount + consAdd,
      };
    });

    const nextOrders = state.orders.map(
      (o): OrderRecord => updatedById.get(o.id) ?? o,
    );

    const first = targets[0];
    const updatedFirst = updatedById.get(first.id) ?? {
      ...first,
      paymentStatus: method,
      receiptId,
    };
    const methodLabel = method === "PAID_CASH" ? "tiền mặt" : "trực tuyến";
    const actor = method === "PAID_CASH" ? "Phục vụ" : "Thanh toán";
    const payLogMsg =
      `Thu ${methodLabel} ${formatVnd(totalPaid)} ` +
      `cho bàn ${first.tableNumber} (${receiptId}).`;
    const nextActivities = this.prependActivity(state.activities, actor, payLogMsg);

    this.saveState({
      ...state,
      ingredients: nextIngredients,
      vouchers: nextVouchers,
      orders: nextOrders,
      activities: nextActivities,
    });

    return {
      ok: true,
      message: `Thanh toán thành công ${formatVnd(totalPaid)} (${receiptId}).`,
      data: updatedFirst,
    };
  }

  /** Computes effective expiry ISO timestamp bounded by supplier primary expiry. */
  private resolveBoundedExpiryIso(
    targetMs: number,
    primaryExpiryDate?: string,
  ): string {
    if (!primaryExpiryDate) {
      return new Date(targetMs).toISOString();
    }
    const primaryEndMs = new Date(`${primaryExpiryDate}T23:59:59`).getTime();
    if (Number.isNaN(primaryEndMs)) {
      return new Date(targetMs).toISOString();
    }
    return new Date(Math.min(targetMs, primaryEndMs)).toISOString();
  }

  /** Admin/HTTT updates standard post-open hours & optional primary expiry date. */
  public updateIngredientShelfLifeRule(
    ingredientId: string,
    openedShelfLifeHours: number,
    primaryExpiryDate?: string,
  ): OperationResult<Ingredient> {
    if (Number.isNaN(openedShelfLifeHours) || openedShelfLifeHours <= 0) {
      return { ok: false, message: "Số giờ chuẩn sau khui phải lớn hơn 0." };
    }
    const state = this.getState();
    const target = state.ingredients.find((i) => i.id === ingredientId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy nguyên liệu." };
    }
    const trimmedExpiry = primaryExpiryDate?.trim();
    const updated: Ingredient = {
      ...target,
      openedShelfLifeHours: Math.round(openedShelfLifeHours),
      primaryExpiryDate:
        primaryExpiryDate !== undefined
          ? trimmedExpiry || undefined
          : target.primaryExpiryDate,
    };
    const nextIngredients = state.ingredients.map((i) =>
      i.id === ingredientId ? updated : i,
    );
    this.saveState({ ...state, ingredients: nextIngredients });
    return {
      ok: true,
      message: `Đã cập nhật quy chuẩn & HSD (${updated.openedShelfLifeHours}h).`,
      data: updated,
    };
  }

  /** Admin/HTTT updates the thermal shelf-life label layout configuration. */
  public updateLabelTemplateConfig(
    config: LabelTemplateConfig,
  ): OperationResult<LabelTemplateConfig> {
    const cleanHeader = config.headerTitle.trim() || "LẨU À LA CARTE";
    const nextConfig: LabelTemplateConfig = {
      headerTitle: cleanHeader,
      showTypeBadge: config.showTypeBadge,
      showStartedAt: config.showStartedAt,
      showCreatedBy: config.showCreatedBy,
      storageNote: config.storageNote.trim(),
    };
    const state = this.getState();
    this.saveState({ ...state, labelTemplateConfig: nextConfig });
    return {
      ok: true,
      message: "Đã lưu cấu hình mẫu tem Date.",
      data: nextConfig,
    };
  }

  /** Admin/HTTT creates or updates a standardized semi-finished prep template. */
  public upsertPrepTemplate(payload: {
    /** Optional template id when editing existing record. */
    readonly id?: string;
    /** Semi-finished prep batch name. */
    readonly name: string;
    /** Source ingredient id limiting max shelf-life. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard shelf-life hours after preparation. */
    readonly prepShelfLifeHours: number;
  }): OperationResult<PrepTemplate> {
    const cleanName = payload.name.trim();
    if (cleanName.length === 0) {
      return { ok: false, message: "Vui lòng nhập tên bán thành phẩm." };
    }
    if (
      Number.isNaN(payload.prepShelfLifeHours) ||
      payload.prepShelfLifeHours <= 0
    ) {
      return { ok: false, message: "Số giờ chuẩn BTP phải lớn hơn 0." };
    }
    const state = this.getState();
    const srcIng = state.ingredients.find(
      (i) => i.id === payload.sourceIngredientId,
    );
    if (!srcIng) {
      return { ok: false, message: "Vui lòng chọn nguyên liệu gốc cấu thành." };
    }
    const templateId =
      payload.id ?? `PREP-${Math.floor(100 + Math.random() * 900)}`;
    const nextItem: PrepTemplate = {
      id: templateId,
      name: cleanName,
      sourceIngredientId: srcIng.id,
      sourceIngredientName: srcIng.name,
      unit: payload.unit.trim() || "Khay",
      prepShelfLifeHours: Math.round(payload.prepShelfLifeHours),
    };
    const exists = state.prepTemplates.some((t) => t.id === templateId);
    const nextTemplates = exists
      ? state.prepTemplates.map((t) => (t.id === templateId ? nextItem : t))
      : [...state.prepTemplates, nextItem];
    this.saveState({ ...state, prepTemplates: nextTemplates });
    return {
      ok: true,
      message: `Đã lưu chuẩn BTP "${cleanName}".`,
      data: nextItem,
    };
  }

  /** Kitchen opens a raw ingredient package and prints a secondary shelf-life label. */
  public openIngredientPackage(
    ingredientId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): OperationResult<ShelfLifeLabel> {
    const state = this.getState();
    const ing = state.ingredients.find((i) => i.id === ingredientId);
    if (!ing) {
      return { ok: false, message: "Không tìm thấy nguyên liệu." };
    }
    const cleanQtyLabel = batchQtyLabel.trim();
    if (cleanQtyLabel.length === 0 || deductStockQty <= 0) {
      return { ok: false, message: "Vui lòng nhập số lượng khui hợp lệ (> 0)." };
    }
    if (ing.primaryExpiryDate) {
      const primaryEnd = new Date(`${ing.primaryExpiryDate}T23:59:59`).getTime();
      if (!Number.isNaN(primaryEnd) && Date.now() > primaryEnd) {
        return {
          ok: false,
          message: `Lô "${ing.name}" đã quá HSD gốc NCC (${ing.primaryExpiryDate}).`,
        };
      }
    }
    const nowMs = Date.now();
    const hours = ing.openedShelfLifeHours ?? 48;
    const effectiveExpiryAt = this.resolveBoundedExpiryIso(
      nowMs + hours * 3600000,
      ing.primaryExpiryDate,
    );
    const label: ShelfLifeLabel = {
      id: `LBL-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: state.activeBranchId,
      labelType: "RAW_OPENED",
      ingredientId: ing.id,
      itemName: ing.name,
      batchQtyLabel: cleanQtyLabel,
      deductStockQty: Number(deductStockQty.toFixed(3)),
      unit: ing.unit,
      startedAt: new Date(nowMs).toISOString(),
      effectiveExpiryAt,
      status: "ACTIVE",
      createdBy: staffName,
    };
    const nextActivities = this.prependActivity(
      state.activities,
      "Bếp",
      `Khui bao bì "${ing.name}" (${cleanQtyLabel}), dán tem hạn ${hours}h.`,
    );
    this.saveState({
      ...state,
      shelfLifeLabels: [label, ...state.shelfLifeLabels],
      activities: nextActivities,
    });
    return { ok: true, message: "Đã dán tem khui bao bì.", data: label };
  }

  /** Kitchen records a semi-finished prep batch bounded by source ingredient date. */
  public createPrepBatchLabel(
    templateId: string,
    batchQtyLabel: string,
    deductStockQty: number,
    staffName: string,
  ): OperationResult<ShelfLifeLabel> {
    const state = this.getState();
    const tpl = state.prepTemplates.find((t) => t.id === templateId);
    if (!tpl) {
      return { ok: false, message: "Không tìm thấy chuẩn bán thành phẩm." };
    }
    const cleanQtyLabel = batchQtyLabel.trim();
    if (cleanQtyLabel.length === 0 || deductStockQty <= 0) {
      return { ok: false, message: "Vui lòng nhập định lượng mẻ BTP (> 0)." };
    }
    const srcIng = state.ingredients.find(
      (i) => i.id === tpl.sourceIngredientId,
    );
    const nowMs = Date.now();
    const targetMs = nowMs + tpl.prepShelfLifeHours * 3600000;
    const activeOpenedSource = state.shelfLifeLabels
      .filter(
        (l) =>
          l.branchId === state.activeBranchId &&
          l.ingredientId === tpl.sourceIngredientId &&
          l.status === "ACTIVE",
      )
      .sort(
        (a, b) =>
          new Date(a.effectiveExpiryAt).getTime() -
          new Date(b.effectiveExpiryAt).getTime(),
      )
      .at(0);
    let boundedIso = this.resolveBoundedExpiryIso(
      targetMs,
      srcIng?.primaryExpiryDate,
    );
    if (activeOpenedSource) {
      const srcLabelMs = new Date(activeOpenedSource.effectiveExpiryAt).getTime();
      if (!Number.isNaN(srcLabelMs) && srcLabelMs < new Date(boundedIso).getTime()) {
        boundedIso = activeOpenedSource.effectiveExpiryAt;
      }
    }
    const label: ShelfLifeLabel = {
      id: `LBL-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: state.activeBranchId,
      labelType: "PREP_BATCH",
      ingredientId: tpl.sourceIngredientId,
      prepTemplateId: tpl.id,
      itemName: tpl.name,
      batchQtyLabel: cleanQtyLabel,
      deductStockQty: Number(deductStockQty.toFixed(3)),
      unit: srcIng?.unit ?? tpl.unit,
      startedAt: new Date(nowMs).toISOString(),
      effectiveExpiryAt: boundedIso,
      status: "ACTIVE",
      createdBy: staffName,
    };
    const nextActivities = this.prependActivity(
      state.activities,
      "Bếp",
      `Sơ chế mẻ BTP "${tpl.name}" (${cleanQtyLabel}).`,
    );
    this.saveState({
      ...state,
      shelfLifeLabels: [label, ...state.shelfLifeLabels],
      activities: nextActivities,
    });
    return { ok: true, message: "Đã tạo tem Bán thành phẩm.", data: label };
  }

  /** Kitchen isolates expired/damaged batch and reports it for Manager approval. */
  public reportLabelForDisposal(
    labelId: string,
    disposalNote: string,
  ): OperationResult<ShelfLifeLabel> {
    const state = this.getState();
    const target = state.shelfLifeLabels.find((l) => l.id === labelId);
    if (!target || target.status !== "ACTIVE") {
      return { ok: false, message: "Chỉ báo hủy được tem đang sử dụng." };
    }
    const cleanNote =
      disposalNote.trim() || "Quá hạn sử dụng — Bếp ngưng dùng, chờ Quản lý hủy.";
    const updated: ShelfLifeLabel = {
      ...target,
      status: "PENDING_DISPOSAL",
      disposalNote: cleanNote,
      reportedAt: new Date().toISOString(),
    };
    const nextLabels = state.shelfLifeLabels.map((l) =>
      l.id === labelId ? updated : l,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Bếp",
      `Báo ngưng dùng & chờ hủy "${target.itemName}" (${target.batchQtyLabel}).`,
    );
    this.saveState({
      ...state,
      shelfLifeLabels: nextLabels,
      activities: nextActivities,
    });
    return { ok: true, message: "Đã chuyển chờ Quản lý duyệt hủy.", data: updated };
  }

  /** Manager or Admin disposes an expired/damaged shelf-life batch and deducts stock. */
  public approveLabelDisposal(
    labelId: string,
    managerName: string,
  ): OperationResult<ShelfLifeLabel> {
    const state = this.getState();
    const target = state.shelfLifeLabels.find((l) => l.id === labelId);
    if (!target || target.status === "DISPOSED") {
      return { ok: false, message: "Tem này đã được đóng hoặc hủy trước đó." };
    }
    const updated: ShelfLifeLabel = {
      ...target,
      status: "DISPOSED",
      disposedBy: managerName,
      disposedAt: new Date().toISOString(),
    };
    const nextLabels = state.shelfLifeLabels.map((l) =>
      l.id === labelId ? updated : l,
    );
    const nextIngredients = state.ingredients.map((ing) => {
      if (ing.id !== target.ingredientId) {
        return ing;
      }
      const nextPhysical = Math.max(
        0,
        Number((ing.physical - target.deductStockQty).toFixed(3)),
      );
      return { ...ing, physical: nextPhysical };
    });
    const nextActivities = this.prependActivity(
      state.activities,
      "Quản lý Kho",
      `Duyệt hủy "${target.itemName}" (-${target.deductStockQty} ${target.unit}).`,
    );
    this.saveState({
      ...state,
      ingredients: nextIngredients,
      shelfLifeLabels: nextLabels,
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã duyệt hủy & trừ ${target.deductStockQty} ${target.unit} khỏi kho.`,
      data: updated,
    };
  }

  /** Records physical stock waste/spoilage, deducts stock, and logs for HTTT. */
  public recordWasteDisposal(payload: {
    /** Branch identifier where disposal occurred. */
    readonly branchId: string;
    /** Disposing ingredient identifier. */
    readonly ingredientId: string;
    /** Positive quantity to deduct from warehouse physical stock. */
    readonly quantity: number;
    /** Categorized reason label. */
    readonly reasonCategory: string;
    /** Mandatory detailed reason for HTTT audit. */
    readonly reasonDetail: string;
    /** Manager full name recording the disposal. */
    readonly staffName: string;
  }): OperationResult<WasteDisposalRecord> {
    if (Number.isNaN(payload.quantity) || payload.quantity <= 0) {
      return { ok: false, message: "Số lượng xuất hủy phải lớn hơn 0." };
    }
    const cleanDetail = payload.reasonDetail.trim();
    if (cleanDetail.length === 0) {
      return {
        ok: false,
        message: "Vui lòng nhập chi tiết lý do hủy để HTTT đối soát.",
      };
    }
    const state = this.getState();
    const target = state.ingredients.find((i) => i.id === payload.ingredientId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy nguyên liệu." };
    }
    const deductedQty = Number(payload.quantity.toFixed(3));
    if (deductedQty > target.physical) {
      return {
        ok: false,
        message:
          `Số lượng hủy vượt quá tồn kho hiện tại ` +
          `(${target.physical} ${target.unit}).`,
      };
    }
    const nextIngredients = state.ingredients.map((ing) => {
      if (ing.id !== target.id) {
        return ing;
      }
      const nextPhysical = Math.max(
        0,
        Number((ing.physical - deductedQty).toFixed(3)),
      );
      return { ...ing, physical: nextPhysical };
    });
    const record: WasteDisposalRecord = {
      id: `WST-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: payload.branchId,
      ingredientId: target.id,
      ingredientName: target.name,
      quantity: deductedQty,
      unit: target.unit,
      reasonCategory: payload.reasonCategory.trim() || "Lý do khác",
      reasonDetail: cleanDetail,
      createdBy: payload.staffName,
      createdAt: new Date().toISOString(),
    };
    const nextActivities = this.prependActivity(
      state.activities,
      "Xuất hủy Kho",
      `Hủy ${deductedQty} ${target.unit} "${target.name}" ` +
        `(${record.reasonCategory}: ${cleanDetail}).`,
    );
    this.saveState({
      ...state,
      ingredients: nextIngredients,
      wasteRecords: [record, ...(state.wasteRecords ?? [])],
      activities: nextActivities,
    });
    return {
      ok: true,
      message: `Đã xuất hủy -${deductedQty} ${target.unit} "${target.name}".`,
      data: record,
    };
  }

  /** Submits a customer dining rating and comment into branch review stream. */
  public submitCustomerReview(payload: {
    /** Branch identifier where dining occurred. */
    readonly branchId: string;
    /** Dining table number. */
    readonly tableNumber: string;
    /** Star rating from 1 to 5. */
    readonly rating: number;
    /** Selected compliment or feedback topic. */
    readonly topic: string;
    /** Customer comment text. */
    readonly comment: string;
  }): OperationResult<CustomerReview> {
    const state = this.getState();
    const clampedRating = Math.max(1, Math.min(5, Math.round(payload.rating)));
    const review: CustomerReview = {
      id: `REV-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: payload.branchId,
      tableNumber: payload.tableNumber,
      rating: clampedRating,
      topic: payload.topic.trim() || "Trải nghiệm chung",
      comment:
        payload.comment.trim() || `Khách hàng đánh giá ${clampedRating} sao.`,
      createdAt: new Date().toISOString(),
    };
    this.saveState({
      ...state,
      reviews: [review, ...state.reviews],
    });
    return {
      ok: true,
      message: "Cảm ơn quý khách đã gửi đánh giá!",
      data: review,
    };
  }

  /** Admin/HTTT cancels an erroneously printed active shelf-life label. */
  public cancelShelfLifeLabelByAdmin(
    labelId: string,
    adminName: string,
  ): OperationResult<ShelfLifeLabel> {
    const state = this.getState();
    const target = state.shelfLifeLabels.find((l) => l.id === labelId);
    if (!target || target.status === "DISPOSED") {
      return { ok: false, message: "Không tìm thấy tem đang hoạt động." };
    }
    const updated: ShelfLifeLabel = {
      ...target,
      status: "DISPOSED",
      disposalNote: "HTTT hủy tem trực tiếp (không trừ tồn kho).",
      disposedBy: adminName,
      disposedAt: new Date().toISOString(),
    };
    const nextLabels = state.shelfLifeLabels.map((l) =>
      l.id === labelId ? updated : l,
    );
    const nextActivities = this.prependActivity(
      state.activities,
      "Quản trị HTTT",
      `Hủy tem "${target.itemName}" (${target.batchQtyLabel}).`,
    );
    this.saveState({
      ...state,
      shelfLifeLabels: nextLabels,
      activities: nextActivities,
    });
    return { ok: true, message: "Đã hủy tem thành công.", data: updated };
  }

  /** Toggles branch active status while guarding against disabling last branch. */
  public toggleBranchActive(branchId: string): OperationResult<Branch> {
    const state = this.getState();
    const target = state.branches.find((b) => b.id === branchId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy chi nhánh." };
    }
    if (target.isActive) {
      const otherActive = state.branches.filter(
        (b) => b.id !== branchId && b.isActive,
      );
      if (otherActive.length === 0) {
        return {
          ok: false,
          message: "Không thể ngưng chi nhánh đang hoạt động duy nhất.",
        };
      }
    }
    const updated: Branch = { ...target, isActive: !target.isActive };
    const nextBranches = state.branches.map((b) =>
      b.id === branchId ? updated : b,
    );
    const nextActiveBranchId =
      !updated.isActive && state.activeBranchId === branchId
        ? (nextBranches.find((b) => b.isActive)?.id ?? state.activeBranchId)
        : state.activeBranchId;
    this.saveState({
      ...state,
      branches: nextBranches,
      activeBranchId: nextActiveBranchId,
    });
    return {
      ok: true,
      message: updated.isActive
        ? `Đã kích hoạt lại "${updated.name}".`
        : `Đã ngưng hoạt động "${updated.name}".`,
      data: updated,
    };
  }

  /** Deletes a newly created branch that has zero operational transactions. */
  public deleteBranch(branchId: string): OperationResult<null> {
    const state = this.getState();
    const target = state.branches.find((b) => b.id === branchId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy chi nhánh." };
    }
    if (state.branches.length <= 1) {
      return {
        ok: false,
        message: "Hệ thống phải giữ tối thiểu 1 chi nhánh.",
      };
    }
    const hasOrders = state.orders.some((o) => o.branchId === branchId);
    const hasPos = state.purchaseOrders.some((p) => p.branchId === branchId);
    const hasStocktake = state.stocktakeHistory.some(
      (s) => s.branchId === branchId,
    );
    if (hasOrders || hasPos || hasStocktake) {
      return {
        ok: false,
        message:
          "Chi nhánh đã phát sinh giao dịch/hóa đơn, chỉ được ngưng hoạt động.",
      };
    }
    const nextBranches = state.branches.filter((b) => b.id !== branchId);
    const removedWhIds = new Set(
      state.warehouses.filter((w) => w.branchId === branchId).map((w) => w.id),
    );
    const nextActiveId =
      state.activeBranchId === branchId
        ? (nextBranches.find((b) => b.isActive)?.id ?? nextBranches[0]?.id ?? "")
        : state.activeBranchId;
    this.saveState({
      ...state,
      branches: nextBranches,
      activeBranchId: nextActiveId,
      warehouses: state.warehouses.filter((w) => w.branchId !== branchId),
      ingredients: state.ingredients.filter(
        (i) => !removedWhIds.has(i.warehouseId),
      ),
      tables: state.tables.filter((t) => t.branchId !== branchId),
    });
    return { ok: true, message: `Đã xóa chi nhánh "${target.name}".` };
  }

  /**
   * Adjusts the standard unit cost of an ingredient (HTTT/Admin governance)
   * and appends an immutable price audit log for branch managers.
   */
  public updateIngredientPrice(payload: {
    /** Branch identifier where adjustment was recorded. */
    readonly branchId: string;
    /** Target ingredient identifier. */
    readonly ingredientId: string;
    /** New standard unit cost in VND. */
    readonly newUnitCost: number;
    /** Previous standard unit cost in VND. */
    readonly oldUnitCost: number;
    /** Reason for adjustment. */
    readonly reason: string;
    /** Full name of Admin/HTTT user who updated the price. */
    readonly updatedBy: string;
  }): OperationResult<IngredientPriceLog> {
    const state = this.getState();
    const target = state.ingredients.find((i) => i.id === payload.ingredientId);
    if (!target) {
      return { ok: false, message: "Không tìm thấy nguyên liệu." };
    }
    if (Number.isNaN(payload.newUnitCost) || payload.newUnitCost <= 0) {
      return { ok: false, message: "Đơn giá mới phải lớn hơn 0." };
    }
    const cleanReason = payload.reason.trim();
    if (cleanReason.length < 3) {
      return { ok: false, message: "Vui lòng nhập lý do điều chỉnh giá." };
    }

    const logItem: IngredientPriceLog = {
      id: `PRC-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      branchId: payload.branchId,
      ingredientId: target.id,
      ingredientName: target.name,
      unit: target.unit,
      oldUnitCost: payload.oldUnitCost,
      newUnitCost: Math.round(payload.newUnitCost),
      reason: cleanReason,
      updatedBy: payload.updatedBy,
      updatedAt: new Date().toISOString(),
    };

    const nextIngredients = state.ingredients.map((ing) =>
      ing.id === target.id
        ? { ...ing, standardUnitCost: Math.round(payload.newUnitCost) }
        : ing,
    );

    this.saveState({
      ...state,
      ingredients: nextIngredients,
      ingredientPriceLogs: [logItem, ...(state.ingredientPriceLogs ?? [])],
      activities: this.prependActivity(
        state.activities,
        "Bảng giá NVL",
        `${payload.updatedBy} điều chỉnh giá "${target.name}" từ ` +
          `${formatVnd(payload.oldUnitCost)} thành ` +
          `${formatVnd(logItem.newUnitCost)}.`,
      ),
    });

    return {
      ok: true,
      message:
        `Đã cập nhật giá chuẩn "${target.name}" thành ` +
        `${formatVnd(logItem.newUnitCost)}/${target.unit}.`,
      data: logItem,
    };
  }

  /** Prepends an activity log entry while keeping history bounded to 40 items. */
  private prependActivity(
    existing: readonly ActivityEvent[],
    source: string,
    message: string,
  ): readonly ActivityEvent[] {
    const item: ActivityEvent = {
      id: `ACT-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      source,
      message,
      createdAt: new Date().toISOString(),
    };
    return [item, ...existing].slice(0, 40);
  }
}

/** Singleton service instance shared across React components. */
export const restaurantService = new MockRestaurantService();
