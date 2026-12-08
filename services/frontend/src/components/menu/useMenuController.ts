import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { useResolvedSession } from "./useResolvedSession";
import { restaurantService } from "@/src/services/restaurantService";
import { resolveDishZoneStatus } from "@/src/components/pos/posTypes";
import type { MenuItem } from "@/src/types/restaurant";

/** Normalizes Vietnamese text for accent-insensitive search matching. */
function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

/** OOP page controller for customer QR ordering and modifier calculation. */
class MenuPageModel {
  /** Builds unique category list prefixed with Tất cả. */
  public getCategories(items: readonly MenuItem[]): readonly string[] {
    const unique = new Set<string>();
    for (const item of items) {
      unique.add(item.category);
    }
    return ["Tất cả", ...Array.from(unique)];
  }

  /** Filters menu items by selected category tab and keyword query. */
  public filterItems(
    items: readonly MenuItem[],
    category: string,
    keyword: string,
  ): readonly MenuItem[] {
    const clean = normalizeSearchText(keyword);
    return items.filter((item) => {
      const catMatch = category === "Tất cả" || item.category === category;
      if (!catMatch) {
        return false;
      }
      if (clean.length === 0) {
        return true;
      }
      return normalizeSearchText(item.name).includes(clean);
    });
  }
}

/** Controller hook for customer QR menu ordering. */
export function useMenuController() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const model = useMemo(() => new MenuPageModel(), []);
  const {
    state,
    activeQrToken,
    setActiveQrToken,
    selectedTableId,
    selectBranch,
    cart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    refreshState,
  } = useRestaurant();

  const qrTokenParam = searchParams.get("t");
  const legacyBranch = searchParams.get("branch");
  const legacyTable = searchParams.get("table");
  const [tamperBlocked, setTamperBlocked] = useState<boolean>(false);

  useEffect(() => {
    const run = async (): Promise<void> => {
      if (legacyBranch !== null || legacyTable !== null) {
        setTamperBlocked(true);
        return;
      }
      if (qrTokenParam === null) {
        setTamperBlocked(false);
        return;
      }
      const resolved =
        await restaurantService.resolveSessionByQrToken(qrTokenParam);
      if (!resolved) {
        setTamperBlocked(true);
        return;
      }
      if (selectedTableId.length > 0 && selectedTableId !== resolved.table.id) {
        clearCart();
      }

      setTamperBlocked(false);
      if (state.activeBranchId !== resolved.table.branchId) {
        selectBranch(resolved.table.branchId);
      }
      if (activeQrToken !== qrTokenParam) {
        setActiveQrToken(qrTokenParam);
      }
      window.history.replaceState(null, "", "/menu");
    };
    void run();
  }, [
    qrTokenParam,
    legacyBranch,
    legacyTable,
    state.activeBranchId,
    state.tables,
    selectedTableId,
    activeQrToken,
    clearCart,
    selectBranch,
    setActiveQrToken,
  ]);

  const effectiveToken = qrTokenParam ?? activeQrToken;
  const resolvedSession = useResolvedSession(effectiveToken, state.tables);

  const activeTable = resolvedSession?.table;

  const isActiveSessionPaid = Boolean(
    activeTable?.activeSessionId &&
    state.orders.some(
      (o) =>
        o.sessionId === activeTable.activeSessionId &&
        o.status !== "CANCELLED" &&
        o.paymentStatus !== "UNPAID",
    ),
  );

  useEffect(() => {
    if (isActiveSessionPaid) {
      navigate("/orders", { replace: true });
    }
  }, [isActiveSessionPaid, navigate]);

  const [category, setCategory] = useState<string>("Tất cả");
  const [keyword, setKeyword] = useState<string>("");
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [serviceCallOpen, setServiceCallOpen] = useState<boolean>(false);

  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  const categories = useMemo(
    () => model.getCategories(state.menuItems),
    [model, state.menuItems],
  );
  const visibleItems = useMemo(
    () => model.filterItems(state.menuItems, category, keyword),
    [model, state.menuItems, category, keyword],
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  const currentModifier = pickingDish?.modifiers.find(
    (m) => m.id === selectedModId,
  );
  const pickingUnitPrice =
    (pickingDish?.price ?? 0) + (currentModifier?.additionalPrice ?? 0);
  const pickingTotalPrice = pickingUnitPrice * dishQty;

  const branchAvailability = (state.dailyAvailability ?? []).filter(
    (d) => d.branchId === state.activeBranchId,
  );
  const availByMenuId = new Map(
    branchAvailability.map((a) => [a.menuItemId, a]),
  );

  /** Opens dish customization dialog preselecting the first modifier. */
  function handleOpenDishDialog(dish: MenuItem): void {
    const zoneStatus = resolveDishZoneStatus(dish, availByMenuId.get(dish.id));
    if (!zoneStatus.canOrder) {
      toast.error(zoneStatus.label);
      return;
    }
    setPickingDish(dish);
    setSelectedModId(dish.modifiers[0]?.id ?? "");
    setDishNote("");
    setDishQty(1);
  }

  /** Confirms adding customized dish into local draft cart. */
  function handleConfirmAddDish(): void {
    if (!pickingDish) {
      return;
    }
    const mod =
      pickingDish.modifiers.find((m) => m.id === selectedModId) ??
      pickingDish.modifiers[0];
    const modId = mod?.id ?? "DEFAULT";
    const modName = mod?.name ?? "Tiêu chuẩn";
    const factor = mod?.quantityFactor ?? 1;
    const unitPrice = Math.max(
      0,
      pickingDish.price + (mod?.additionalPrice ?? 0),
    );
    const cleanNote = dishNote.trim();
    const lineKey = `${pickingDish.id}::${modId}::${cleanNote}`;

    addToCart({
      lineKey,
      menuItemId: pickingDish.id,
      name: pickingDish.name,
      station: pickingDish.station,
      modifierId: modId,
      modifierName: modName,
      quantityFactor: factor,
      unitPrice,
      quantity: dishQty,
      note: cleanNote,
      imageUrl: pickingDish.imageUrl,
    });
    setPickingDish(null);
  }

  /** Submits order round directly to kitchen and clears cart on success. */
  async function handleSubmitOrder(): Promise<void> {
    if (!activeTable) {
      toast.error("Không xác định được bàn để đặt món.");
      return;
    }
    const result = await restaurantService.placeOrder({
      tableId: activeTable.id,
      items: cart,
      voucherCode: null,
      payOnlineNow: false,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    clearCart();
    setCartOpen(false);
    refreshState();
    toast.success(result.message);
    navigate("/orders");
  }

  const isSeatedSession =
    !tamperBlocked && resolvedSession !== null && activeTable !== undefined;

  const badgeTitle =
    isSeatedSession && activeTable
      ? `Bàn ${activeTable.tableNumber}`
      : undefined;

  return {
    navigate,
    state,
    refreshState,
    cart,
    updateCartQty,
    clearCart,
    removeFromCart,
    tamperBlocked,
    setTamperBlocked,
    resolvedSession,
    activeTable,
    category,
    setCategory,
    keyword,
    setKeyword,
    cartOpen,
    setCartOpen,
    serviceCallOpen,
    setServiceCallOpen,
    pickingDish,
    setPickingDish,
    selectedModId,
    setSelectedModId,
    dishNote,
    setDishNote,
    dishQty,
    setDishQty,
    categories,
    visibleItems,
    branchAvailability,
    subtotal,
    currentModifier,
    pickingUnitPrice,
    pickingTotalPrice,
    handleOpenDishDialog,
    handleConfirmAddDish,
    handleSubmitOrder,
    isSeatedSession,
    badgeTitle,
  };
}

/** Return type of useMenuController. */
export type MenuController = ReturnType<typeof useMenuController>;
