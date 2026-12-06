import { useState } from "react";

import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type KitchenStation,
  type MenuItem,
  PERMISSIONS,
} from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

export const STANDARD_CATEGORIES: readonly string[] = [
  "Nước Lẩu",
  "Thịt",
  "Hải Sản",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ Uống",
];

/** Dish promotional badge option or NONE. */
type DishBadgeChoice = "NONE" | "HOT" | "NEW" | "BEST_SELLER";

/** Safely converts string into KitchenStation without type assertions. */
export function parseStation(val: string | null): KitchenStation {
  if (val === "HOT_POT" || val === "COLD_PREP" || val === "BAR") {
    return val;
  }
  return "COLD_PREP";
}

/** Safely converts select string into DishBadgeChoice. */
export function parseBadgeChoice(val: string | null): DishBadgeChoice {
  if (val === "HOT" || val === "NEW" || val === "BEST_SELLER") {
    return val;
  }
  return "NONE";
}

/** Returns Vietnamese label for dish merchandising badge. */
export function getBadgeText(badge: DishBadgeChoice): string {
  switch (badge) {
    case "HOT":
      return "Nổi bật";
    case "NEW":
      return "Món mới";
    case "BEST_SELLER":
      return "Bán chạy";
    case "NONE":
      return "Không gắn nhãn";
  }
}

/**
 * Branch and Menu management page: Branch Managers toggle instant ON/OFF item
 * availability, while System Admins create/edit dishes, photos, prices, and
 * branches.
 */
/** Controller hook for catalog & menu item management. */
export function useCatalogController() {
  const { state, currentUser, refreshState } = useRestaurant();

  const canEditCatalog = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.USER_WRITE,
  );

  const [draftQuery, setDraftQuery] = useState<string>("");
  const [submittedQuery, setSubmittedQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [dishModalOpen, setDishModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [dishName, setDishName] = useState<string>("");
  const [dishCat, setDishCat] = useState<string>("Thịt");
  const [dishStation, setDishStation] = useState<KitchenStation>("COLD_PREP");
  const [dishPrice, setDishPrice] = useState<string>("");
  const [dishDesc, setDishDesc] = useState<string>("");
  const [dishImageUrl, setDishImageUrl] = useState<string>("");
  const [dishBadge, setDishBadge] = useState<DishBadgeChoice>("NONE");
  const [dishErrors, setDishErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens centered modal to create a new dish or edit an existing one. */
  function openDishEditor(dish?: MenuItem): void {
    if (!canEditCatalog) {
      return;
    }
    setDishErrors(new Map<string, string>());
    if (dish) {
      setEditingId(dish.id);
      setDishName(dish.name);
      setDishCat(dish.category);
      setDishStation(dish.station);
      setDishPrice(String(dish.price));
      setDishDesc(dish.description);
      setDishImageUrl(dish.imageUrl ?? "");
      setDishBadge(dish.badge ?? "NONE");
    } else {
      setEditingId(undefined);
      setDishName("");
      setDishCat("Thịt");
      setDishStation("COLD_PREP");
      setDishPrice("");
      setDishDesc("");
      setDishImageUrl("");
      setDishBadge("NONE");
    }
    setDishModalOpen(true);
  }

  /** Validates inline fields and saves menu dish details back to store. */
  async function handleSaveDish(): Promise<void> {
    const errs = new Map<string, string>();
    const priceNum = Number(dishPrice);
    if (dishName.trim().length === 0) {
      errs.set("name", "Vui lòng nhập tên món ăn.");
    }
    if (
      dishPrice.trim().length === 0 ||
      Number.isNaN(priceNum) ||
      priceNum < 0
    ) {
      errs.set("price", "Vui lòng nhập giá niêm yết hợp lệ (>= 0).");
    }
    if (errs.size > 0) {
      setDishErrors(errs);
      return;
    }
    const res = await restaurantService.upsertMenuItem({
      id: editingId,
      name: dishName,
      category: dishCat,
      station: dishStation,
      price: priceNum,
      description: dishDesc,
      imageUrl: dishImageUrl,
      badge: dishBadge === "NONE" ? undefined : dishBadge,
    });
    if (!res.ok) {
      setDishErrors(new Map([["name", res.message]]));
      return;
    }
    toast.success(res.message);
    setDishModalOpen(false);
    refreshState();
  }

  /** Soft-deletes a menu dish and refreshes catalog state. */
  async function handleDeleteDish(dish: MenuItem): Promise<void> {
    const res = await restaurantService.deleteMenuItem(dish.id);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    refreshState();
  }

  /** Submits search keyword to filter menu catalog. */
  function handleSubmitSearch(): void {
    setSubmittedQuery(draftQuery);
  }

  /** Clears search keywords. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
  }

  const filteredMenu = state.menuItems.filter((m) => {
    if (categoryFilter !== "ALL" && m.category !== categoryFilter) {
      return false;
    }
    const q = submittedQuery.trim().toLowerCase();
    return q.length === 0 || m.name.toLowerCase().includes(q);
  });

  const categoryChoices = STANDARD_CATEGORIES.includes(dishCat)
    ? STANDARD_CATEGORIES
    : [...STANDARD_CATEGORIES, dishCat];

  return {
    state,
    refreshState,
    canEditCatalog,
    draftQuery,
    setDraftQuery,
    submittedQuery,
    categoryFilter,
    setCategoryFilter,
    dishModalOpen,
    setDishModalOpen,
    editingId,
    dishName,
    setDishName,
    dishCat,
    setDishCat,
    dishStation,
    setDishStation,
    dishPrice,
    setDishPrice,
    dishDesc,
    setDishDesc,
    dishImageUrl,
    setDishImageUrl,
    dishBadge,
    setDishBadge,
    dishErrors,
    setDishErrors,
    openDishEditor,
    handleSaveDish,
    handleDeleteDish,
    handleSubmitSearch,
    handleClearSearch,
    filteredMenu,
    categoryChoices,
  };
}

/** Return type of useCatalogController. */
export type CatalogController = ReturnType<typeof useCatalogController>;
