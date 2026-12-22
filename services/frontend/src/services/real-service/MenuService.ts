/**
 * Real Restaurant Service - Menu & BOM Operations backed by Phase 2
 * `restaurant-service` and Phase 3 `inventory-service` recipes.
 */

import { inventoryApi } from "../api/inventory";
import { restaurantApi } from "../api/restaurant";
import type {
  BomItem,
  ItemModifier,
  MenuItem,
  OperationResult,
  UpsertMenuItemPayload,
} from "./types";
import { stateLoader } from "./state";
import { convertApiMenuItem } from "./utils";

/** Menu catalog and dish BOM recipe service. */
export class MenuService {
  /** Toggles a menu item's availability flag. */
  public async toggleMenuItemAvailability(menuId: string): Promise<void> {
    const current = await restaurantApi.getMenuItem(menuId);
    if (!current.ok) {
      return;
    }
    await restaurantApi.updateMenuItem(menuId, {
      is_available: !current.data.is_available,
    });
  }

  /** Creates a new menu item or updates an existing one. */
  public async upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): Promise<OperationResult<MenuItem>> {
    const mappedModifiers = payload.modifiers?.map((m) => ({
      name: m.name.trim(),
      quantity_factor: m.quantityFactor,
      price_delta: m.additionalPrice,
      is_active: true,
    }));
    const baseReq = {
      name: payload.name.trim(),
      description: payload.description.trim() || undefined,
      price: payload.price,
      station: payload.station,
      image_url: payload.imageUrl?.trim() || undefined,
      badge: payload.badge ?? null,
      recipe_steps: payload.recipeSteps ? [...payload.recipeSteps] : undefined,
      modifiers: mappedModifiers,
    };
    let res;
    if (payload.id) {
      res = await restaurantApi.updateMenuItem(payload.id, baseReq);
    } else {
      const catRes = await restaurantApi.listCategories();
      if (!catRes.ok || catRes.data.length === 0) {
        return {
          ok: false,
          message: "Không tìm thấy danh mục món ăn hợp lệ để tạo món mới.",
        };
      }
      const matchedCat =
        catRes.data.find(
          (c) => c.name.toLowerCase() === payload.category.trim().toLowerCase(),
        ) ?? catRes.data[0];
      res = await restaurantApi.createMenuItem({
        ...baseReq,
        category_id: matchedCat.id,
      });
    }
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    const converted = convertApiMenuItem(res.data);
    const item: MenuItem = {
      ...converted,
      category:
        res.data.category_name?.trim() ||
        payload.category ||
        converted.category,
    };
    stateLoader.upsertCachedMenuItem(item);
    return {
      ok: true,
      message: payload.id
        ? `Đã cập nhật món ${res.data.name}.`
        : `Đã thêm món ${res.data.name} vào thực đơn.`,
      data: item,
    };
  }

  /** Soft-deletes a menu item (UC-008). */
  public async deleteMenuItem(menuId: string): Promise<OperationResult<null>> {
    const res = await restaurantApi.deleteMenuItem(menuId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    stateLoader.removeCachedMenuItem(menuId);
    return {
      ok: true,
      message: "Đã xóa món ăn khỏi thực đơn.",
      data: null,
    };
  }

  /** Publishes a new active BOM recipe version for a dish (UC-020). */
  public async updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    _recipeSteps?: readonly string[],
    _modifiers?: readonly ItemModifier[],
  ): Promise<OperationResult<null>> {
    void _recipeSteps;
    void _modifiers;
    if (bom.length === 0) {
      return {
        ok: true,
        message: "Đã lưu thông tin món ăn (chưa khai báo nguyên liệu BOM).",
        data: null,
      };
    }
    const res = await inventoryApi.createRecipe({
      menu_item_id: menuId,
      items: bom.map((line) => ({
        ingredient_id: line.ingredientId,
        quantity_per_unit: line.baseQuantity,
        unit: line.unit,
      })),
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã lưu định mức BOM phiên bản v${res.data.version}.`,
      data: null,
    };
  }
}
