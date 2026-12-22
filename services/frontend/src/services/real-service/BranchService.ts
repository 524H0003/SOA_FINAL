/**
 * Real Restaurant Service - Branch Operations backed by Phase 2
 * `restaurant-service` `/api/v1/branches` endpoints.
 */

import { restaurantApi } from "../api/restaurant";
import type { ApiError } from "../api/client";
import { stateLoader } from "./state";
import type { Branch, OperationResult } from "./types";
import { convertApiBranch } from "./utils";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getFieldErrors(error: ApiError): Readonly<Record<string, string>> {
  const envelope = error.details?.error;
  if (!isRecord(envelope)) {
    return {};
  }
  const details = envelope.details;
  if (!isRecord(details)) {
    return {};
  }
  const fields = details.fields;
  if (!Array.isArray(fields)) {
    return {};
  }

  const fieldErrors = new Map<string, string>();
  for (const field of fields) {
    if (!isRecord(field)) {
      continue;
    }
    if (typeof field.field !== "string" || typeof field.message !== "string") {
      continue;
    }
    const name = field.field.split(".").at(-1);
    if (name) {
      fieldErrors.set(name, field.message);
    }
  }
  return Object.fromEntries(fieldErrors);
}

/** Branch management service calling Restaurant Service APIs. */
export class BranchService {
  /** Adds a new restaurant branch to the active restaurant. */
  public async addBranch(
    name: string,
    address: string,
    phone: string,
  ): Promise<OperationResult<Branch>> {
    const state = stateLoader.getCachedState();
    const activeBranch = state.branches.find(
      (branch) => branch.id === state.activeBranchId,
    );
    if (!activeBranch) {
      return {
        ok: false,
        message: "Không tìm thấy nhà hàng của chi nhánh đang chọn.",
      };
    }
    const res = await restaurantApi.createBranch({
      restaurant_id: activeBranch.restaurantId,
      name,
      address,
      phone,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error.message,
        fieldErrors: getFieldErrors(res.error),
      };
    }
    return {
      ok: true,
      message: `Đã thêm chi nhánh ${res.data.name}.`,
      data: convertApiBranch(res.data),
    };
  }

  /** Toggles branch active operational status. */
  public async toggleBranchActive(
    branchId: string,
  ): Promise<OperationResult<Branch>> {
    const listRes = await restaurantApi.listBranches();
    if (!listRes.ok) {
      return { ok: false, message: listRes.error.message };
    }
    const existing = listRes.data.find((b) => b.id === branchId);
    if (!existing) {
      return { ok: false, message: "Không tìm thấy chi nhánh cần cập nhật." };
    }
    const updateRes = await restaurantApi.updateBranch(branchId, {
      is_active: !existing.is_active,
    });
    if (!updateRes.ok) {
      return { ok: false, message: updateRes.error.message };
    }
    const updated = convertApiBranch(updateRes.data);
    return {
      ok: true,
      message: updated.isActive
        ? `Đã mở lại chi nhánh ${updated.name}.`
        : `Đã tạm ngưng chi nhánh ${updated.name}.`,
      data: updated,
    };
  }

  /** Soft-deletes a restaurant branch. */
  public async deleteBranch(branchId: string): Promise<OperationResult<null>> {
    const res = await restaurantApi.deleteBranch(branchId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã xóa chi nhánh thành công.", data: null };
  }
}
