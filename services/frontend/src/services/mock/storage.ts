import { createSeedState } from "@/src/services/seedData";
import type {
  ActivityEvent,
  Ingredient,
  MenuItem,
  PurchaseOrder,
  PurchaseOrderLine,
  RestaurantState,
  WasteDisposalRecord,
} from "@/src/types/restaurant";

const STORAGE_KEY = "soa_hotpot_state_v4";
let lastSyncedVersion = 0;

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

/** Reads current state from localStorage or initializes fresh seed data. */
export function readPersistedState(): RestaurantState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = parseUnknownJson(raw);
      if (isValidRestaurantState(parsed)) {
        const seedState = createSeedState();
        const seedMenu = seedState.menuItems;
        const parsedIds = new Set(parsed.menuItems.map((d) => d.id));
        const mergedMenu: MenuItem[] = parsed.menuItems.map(
          (dish): MenuItem => {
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
          },
        );
        for (const seedDish of seedMenu) {
          if (!parsedIds.has(seedDish.id)) {
            mergedMenu.push(seedDish);
          }
        }
        const parsedIngIds = new Set(parsed.ingredients.map((i) => i.id));
        const mergedIngredients: Ingredient[] = parsed.ingredients.map(
          (ing) => {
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
          },
        );
        for (const seedIng of seedState.ingredients) {
          if (!parsedIngIds.has(seedIng.id)) {
            mergedIngredients.push(seedIng);
          }
        }
        const migratedUsers = parsed.users.map((u) => {
          let nextUser = u;
          if (u.id === "USR-CUST" && u.fullName.includes("Minh Anh")) {
            nextUser = { ...nextUser, fullName: "Khách tại bàn" };
          } else if (u.role !== "CUSTOMER") {
            const cleanName = u.fullName.replace(/\s*\([^)]*\)\s*$/, "");
            if (cleanName !== u.fullName) {
              nextUser = { ...nextUser, fullName: cleanName };
            }
          }
          if (u.id === "USR-MANAGER" && u.bitmask === 37) {
            nextUser = { ...nextUser, bitmask: 125 };
          }
          return nextUser;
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
        const migratedPurchaseOrders = rawPos.map((po): PurchaseOrder => ({
          ...po,
          lines: po.lines.map((line): PurchaseOrderLine => ({
            ...line,
            unit: normalizeUnit(line.unit),
          })),
        }));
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
              ing.openedShelfLifeHours ?? seedMatch?.openedShelfLifeHours ?? 48,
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
  writePersistedState(seed, false);
  return seed;
}

/** Extracts numeric version and valid state from dev-state JSON response. */
function parseDevSyncPayload(payload: unknown): {
  /** Monotonic server state version. */
  readonly version: number;
  /** Validated restaurant state snapshot, or null. */
  readonly state: RestaurantState | null;
} | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const version =
    "version" in payload && typeof payload.version === "number"
      ? payload.version
      : 0;
  const rawState = "state" in payload ? payload.state : null;
  const state = isValidRestaurantState(rawState) ? rawState : null;
  return { version, state };
}

/** Persists state to localStorage and syncs to Vite dev server when enabled. */
export function writePersistedState(
  state: RestaurantState,
  syncToServer = true,
): void {
  try {
    const raw = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, raw);
    if (syncToServer && import.meta.env.DEV && typeof fetch === "function") {
      void fetch("/api/dev-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: unknown) => {
          const parsed = parseDevSyncPayload(data);
          if (parsed && parsed.version > lastSyncedVersion) {
            lastSyncedVersion = parsed.version;
          }
        })
        .catch(() => undefined);
    }
  } catch {
    // Ignore storage quota errors in demo mode.
  }
}

/** Fetches shared restaurant state from the Vite dev server if newer. */
export async function syncStateFromDevServer(): Promise<RestaurantState | null> {
  if (!import.meta.env.DEV || typeof fetch !== "function") {
    return null;
  }
  try {
    const res = await fetch("/api/dev-state");
    if (!res.ok) {
      return null;
    }
    const raw: unknown = await res.json();
    const parsed = parseDevSyncPayload(raw);
    if (!parsed || !parsed.state || parsed.version <= lastSyncedVersion) {
      return null;
    }
    lastSyncedVersion = parsed.version;
    writePersistedState(parsed.state, false);
    return parsed.state;
  } catch {
    return null;
  }
}

/** Prepends an activity log entry while keeping history bounded to 40 items. */
export function prependActivityEntry(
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
