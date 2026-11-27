/**
 * Real Restaurant Service - Branch Management.
 * Methods for managing restaurant branches.
 */

import { restaurantApi } from "../api";
import { MockRestaurantService } from "../MockRestaurantService";
import type {
  Branch,
  OperationResult,
} from "@/src/types/restaurant";

export class BranchService {
  private useMockFallback: () => boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: () => boolean,
    getMockService: () => MockRestaurantService,
  ) {
    this.useMockFallback = useMockFallback;
    this.getMockService = getMockService;
  }

  /** Adds a new restaurant branch along with default cold & dry warehouses. */
  public async addBranch(
    name: string,
    address: string,
    phone: string,
  ): Promise<OperationResult<Branch>> {
    if (this.useMockFallback()) {
      return this.getMockService().addBranch(name, address, phone);
    }

    try {
      const result = await restaurantApi.createBranch({
        restaurant_id: "default", // TODO: get from context
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
      });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to add branch" };
      }
      // Convert API Branch to frontend Branch type
      const frontendBranch: Branch = {
        ...result.data,
        isActive: result.data.is_active,
      };
      return { ok: true, message: `Đã thêm chi nhánh ${frontendBranch.name}.`, data: frontendBranch };
    } catch (error) {
      return { ok: false, message: `Lỗi thêm chi nhánh: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Toggles branch active status. */
  public async toggleBranchActive(branchId: string): Promise<OperationResult<Branch>> {
    if (this.useMockFallback()) {
      return this.getMockService().toggleBranchActive(branchId);
    }

    try {
      // First get current branch to know its current status
      const getResult = await restaurantApi.getBranch(branchId);
      if (!getResult.ok) {
        return { ok: false, message: getResult.error?.message || "Branch not found" };
      }
      const currentBranch = getResult.data;
      const newStatus = !currentBranch.is_active;
      
      const result = await restaurantApi.updateBranch(branchId, { is_active: newStatus });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to toggle branch" };
      }
      // Convert API Branch to frontend Branch type
      const frontendBranch: Branch = {
        ...result.data,
        isActive: result.data.is_active,
      };
      return {
        ok: true,
        message: frontendBranch.isActive ? `Đã kích hoạt lại "${frontendBranch.name}".` : `Đã ngưng hoạt động "${frontendBranch.name}".`,
        data: frontendBranch,
      };
    } catch (error) {
      return { ok: false, message: `Lỗi chuyển trạng thái chi nhánh: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Deletes a newly created branch that has zero operational transactions. */
  public async deleteBranch(branchId: string): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().deleteBranch(branchId);
    }

    try {
      const result = await restaurantApi.deleteBranch(branchId);
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to delete branch" };
      }
      return { ok: true, message: `Đã xóa chi nhánh.` };
    } catch (error) {
      return { ok: false, message: `Lỗi xóa chi nhánh: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }
}