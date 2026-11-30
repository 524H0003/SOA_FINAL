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
    const req = {
      name: payload.name.trim(),
      description: payload.description.trim(),
      price: payload.price,
      station: payload.station,
      image_url: payload.imageUrl?.trim() || undefined,
    };
    const res = payload.id
      ? await restaurantApi.updateMenuItem(payload.id, req)
      : await restaurantApi.createMenuItem(req);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: payload.id
        ? `Đã cập nhật món ${res.data.name}.`
        : `Đã thêm món ${res.data.name} vào thực đơn.`,
      data: convertApiMenuItem(res.data),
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
