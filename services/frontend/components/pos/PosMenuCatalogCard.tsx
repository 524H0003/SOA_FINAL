import { UtensilsCrossed } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  GridLayout,
  MenuFilterBar,
  PosDishTile,
  type PosTableTab,
  Stack,
  type VoucherQuickPickItem,
} from "@/components/layout/LayoutPrimitives";
import type {
  CartItem,
  DiningTable,
  MenuItem,
  OrderRecord,
  Voucher,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Builds a CartItem entry from a dish, selected modifier, qty, and note. */
export function buildPosDraftItem(
  dish: MenuItem,
  selectedModId?: string,
  quantity: number = 1,
  note: string = "",
): CartItem {
  const mod =
    (selectedModId
      ? dish.modifiers.find((m) => m.id === selectedModId)
      : undefined) ?? dish.modifiers[0];
  const modId = mod?.id ?? "DEF";
  const cleanNote = note.trim();
  const unitPrice = Math.max(0, dish.price + (mod?.additionalPrice ?? 0));
  return {
    lineKey: `${dish.id}::${modId}::${cleanNote || "POS"}`,
    menuItemId: dish.id,
    name: dish.name,
    station: dish.station,
    modifierId: modId,
    modifierName: mod?.name ?? "Tiêu chuẩn",
    quantityFactor: mod?.quantityFactor ?? 1,
    unitPrice,
    quantity,
    note: cleanNote,
    imageUrl: dish.imageUrl,
  };
}

/** Filters active public branch vouchers for POS 1-tap quick-pick bar. */
export function buildQuickPickVouchers(
  vouchers: readonly Voucher[],
  activeBranchId: string,
): readonly VoucherQuickPickItem[] {
  const todayYmd = new Date().toISOString().slice(0, 10);
  return vouchers
    .filter(
      (v) =>
        v.isActive &&
        v.isPublic !== false &&
        (!v.validFrom || todayYmd >= v.validFrom) &&
        todayYmd <= v.validUntil &&
        (!v.branchId || v.branchId === activeBranchId) &&
        v.heldCount + v.consumedCount < v.usageLimit,
    )
    .map((v) => ({
      code: v.code,
      subtitle:
        v.discountType === "PERCENT"
          ? `Giảm ${v.discountValue}%`
          : `Giảm ${formatVnd(v.discountValue)}`,
    }));
}

/** Builds occupied table switcher tabs with live unpaid totals. */
export function buildPosTableTabs(
  occupiedTables: readonly DiningTable[],
  orders: readonly OrderRecord[],
): readonly PosTableTab[] {
  return occupiedTables.map((t) => {
    const tblUnpaidTotal = t.activeSessionId
      ? orders
          .filter(
            (o) =>
              o.sessionId === t.activeSessionId &&
              o.status !== "CANCELLED" &&
              o.paymentStatus === "UNPAID",
          )
          .reduce((sum, o) => sum + o.finalTotal, 0)
      : 0;
    return {
      id: t.id,
      tableNumber: t.tableNumber,
      areaName: t.areaName,
      billState: tblUnpaidTotal > 0 ? "UNPAID" : "EMPTY",
      billTotalText: formatVnd(tblUnpaidTotal),
    };
  });
}

/** Filters POS catalog dishes by category and keyword query. */
export function filterPosDishes(
  menuItems: readonly MenuItem[],
  activeCategory: string,
  dishQuery: string,
): readonly MenuItem[] {
  const clean = dishQuery.trim().toLowerCase();
  return menuItems.filter((m) => {
    const catMatch =
      activeCategory === "Tất cả" || m.category === activeCategory;
    if (!catMatch) {
      return false;
    }
    return clean.length === 0 || m.name.toLowerCase().includes(clean);
  });
}

/** Props for PosMenuCatalogCard. */
export interface PosMenuCatalogCardProps {
  /** Active dining table number. */
  readonly tableNumber: string;
  /** Unique dish categories prefixed with Tất cả. */
  readonly categories: readonly string[];
  /** Currently selected category filter. */
  readonly activeCategory: string;
  /** Updates selected category filter. */
  readonly onSelectCategory: (category: string) => void;
  /** Current search query text. */
  readonly dishQuery: string;
  /** Updates search query text. */
  readonly onDishQueryChange: (q: string) => void;
  /** Filtered menu items to render. */
  readonly filteredDishes: readonly MenuItem[];
  /** Unsent POS draft lines for draft count badges. */
  readonly posDraft: readonly CartItem[];
  /** True when viewed by Admin read-only monitor. */
  readonly isAdminMonitor: boolean;
  /** Quick adds default modifier of dish. */
  readonly onQuickAdd: (dish: MenuItem) => void;
  /** Opens dish customization dialog. */
  readonly onCustomize: (dish: MenuItem) => void;
}

/** Left-side POS dish catalog card extracted from PosPage. */
export function PosMenuCatalogCard({
  tableNumber,
  categories,
  activeCategory,
  onSelectCategory,
  dishQuery,
  onDishQueryChange,
  filteredDishes,
  posDraft,
  isAdminMonitor,
  onQuickAdd,
  onCustomize,
}: PosMenuCatalogCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Chọn món cho Bàn {tableNumber}</CardTitle>
        <CardDescription>
          Bấm + để thêm nhanh mặc định, hoặc bấm trực tiếp vào món để chọn tùy
          chọn &amp; ghi chú bếp.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Stack gap="md">
          <MenuFilterBar
            stacked
            categories={categories}
            activeCategory={activeCategory}
            onSelectCategory={onSelectCategory}
            keyword={dishQuery}
            onKeywordChange={onDishQueryChange}
          />

          {filteredDishes.length === 0 ? (
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UtensilsCrossed />
                </EmptyMedia>
                <EmptyTitle>Không tìm thấy món phù hợp</EmptyTitle>
                <EmptyDescription>
                  Thử xóa từ khóa hoặc chuyển sang danh mục Tất cả.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <GridLayout cols={2}>
              {filteredDishes.map((dish) => {
                const draftQty = posDraft
                  .filter((c) => c.menuItemId === dish.id)
                  .reduce((sum, c) => sum + c.quantity, 0);
                return (
                  <PosDishTile
                    key={dish.id}
                    name={dish.name}
                    category={dish.category}
                    priceText={formatVnd(dish.price)}
                    imageUrl={dish.imageUrl}
                    isAvailable={dish.isAvailable}
                    draftQty={draftQty}
                    readOnly={isAdminMonitor}
                    onAdd={() => onQuickAdd(dish)}
                    onCustomize={() => onCustomize(dish)}
                  />
                );
              })}
            </GridLayout>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
