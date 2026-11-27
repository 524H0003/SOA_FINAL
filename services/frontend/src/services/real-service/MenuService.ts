/**
 * Real Restaurant Service - Menu & Category Management.
 * Methods for managing menu items, categories, and BOM.
 */

import { restaurantApi, inventoryApi } from "../api";
import { MockRestaurantService } from "../MockRestaurantService";
import type {
  BomItem,
  ItemModifier,
  MenuItem,
  OperationResult,
} from "@/src/types/restaurant";
import type { UpsertMenuItemPayload } from "./types";

export class MenuService {
  private useMockFallback: () => boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: () => boolean,
    getMockService: () => MockRestaurantService,
  ) {
    this.useMockFallback = useMockFallback;
    this.getMockService = getMockService;
  }

  /** Toggles menu item availability. */
  public async toggleMenuItemAvailability(menuId: string): Promise<void> {
    if (this.useMockFallback()) {
      this.getMockService().toggleMenuItemAvailability(menuId);
      return;
    }

    try {
      const result = await restaurantApi.getMenuItem(menuId);
      if (!result.ok) {
        console.error("Failed to get menu item:", result.error?.message);
        return;
      }
      const currentItem = result.data;
      const updateResult = await restaurantApi.updateMenuItem(menuId, {
        is_available: !currentItem.is_available,
      });
      if (!updateResult.ok) {
        console.error("Failed to toggle menu item:", updateResult.error?.message);
      }
    } catch (error) {
      console.error("Error toggling menu item:", error);
    }
  }

  /** Creates or updates a hotpot menu dish. */
  public async upsertMenuItem(
    payload: UpsertMenuItemPayload,
  ): Promise<OperationResult<MenuItem>> {
    if (this.useMockFallback()) {
      return this.getMockService().upsertMenuItem(payload);
    }

    try {
      let result;
      if (payload.id) {
        result = await restaurantApi.updateMenuItem(payload.id, {
          category_id: payload.category,
          name: payload.name.trim(),
          description: payload.description.trim(),
          price: payload.price,
          image_url: payload.imageUrl || "",
          preparation_time: 15, // default
        });
      } else {
        result = await restaurantApi.createMenuItem({
          category_id: payload.category,
          name: payload.name.trim(),
          description: payload.description.trim(),
          price: payload.price,
          image_url: payload.imageUrl || "",
          preparation_time: 15, // default
        });
      }
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to upsert menu item" };
      }
      // Convert API MenuItem to frontend MenuItem type
      const frontendMenuItem: MenuItem = {
        id: result.data.id,
        category: result.data.category_id,
        name: result.data.name,
        description: result.data.description,
        price: result.data.price,
        imageUrl: result.data.image_url,
        station: "HOT_POT", // default
        isAvailable: result.data.is_available,
        modifiers: [],
        bom: [],
      };
      return { ok: true, message: payload.id ? `Đã cập nhật món "${frontendMenuItem.name}".` : `Đã thêm món "${frontendMenuItem.name}".`, data: frontendMenuItem };
    } catch (error) {
      return { ok: false, message: `Lỗi upsert món: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Updates BOM ingredients, optional SOP steps & portion modifiers for a dish. */
  public async updateMenuBom(
    menuId: string,
    bom: readonly BomItem[],
    recipeSteps?: readonly string[],
    modifiers?: readonly ItemModifier[],
  ): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().updateMenuBom(menuId, bom, recipeSteps, modifiers);
    }

    try {
      // Delete existing recipes for this menu item
      const listResult = await inventoryApi.listRecipes({ menu_item_id: menuId });
      if (listResult.ok) {
        for (const recipe of listResult.data.items) {
          const deleteResult = await inventoryApi.deleteRecipe(recipe.id);
          if (!deleteResult.ok) {
            return {
              ok: false,
              message: deleteResult.error?.message || "Failed to delete recipe",
            };
          }
        }
      }
      
      // Create new recipes from BOM
      for (const item of bom) {
        const createResult = await inventoryApi.createRecipe({
          menu_item_id: menuId,
          ingredient_id: item.ingredientId,
          quantity: item.baseQuantity,
          unit: item.unit,
        });
        if (!createResult.ok) {
          return {
            ok: false,
            message: createResult.error?.message || "Failed to create recipe",
          };
        }
      }
      
      return { ok: true, message: "Đã cập nhật công thức món ăn." };
    } catch (error) {
      return { ok: false, message: `Lỗi cập nhật BOM: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }
}