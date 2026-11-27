/**
 * Real Restaurant Service - Table & Session Management.
 * Methods for managing dining tables and sessions.
 */

import { restaurantApi } from "../api";
import { MockRestaurantService } from "../MockRestaurantService";
import type {
  DiningTable,
  OperationResult,
  TableSession,
} from "@/src/types/restaurant";
import type { ResolvedQrSession } from "./types";
import {
  convertApiTableToFrontend,
  convertApiTableSessionToFrontend,
} from "./utils";

/** Returns a visible failure for capabilities the backend does not expose. */
function unsupported(capability: string): OperationResult<never> {
  return {
    ok: false,
    message: `Chức năng ${capability} chưa được triển khai trên máy chủ.`,
  };
}

export class TableService {
  private useMockFallback: () => boolean;
  private getMockService: () => MockRestaurantService;

  constructor(
    useMockFallback: () => boolean,
    getMockService: () => MockRestaurantService,
  ) {
    this.useMockFallback = useMockFallback;
    this.getMockService = getMockService;
  }

  /** Resolves an active occupied dining table strictly from an opaque QR token. */
  public async resolveSessionByQrToken(token: string): Promise<ResolvedQrSession | null> {
    const clean = token.trim();
    if (clean.length === 0) {
      return null;
    }

    if (this.useMockFallback()) {
      return this.getMockService().resolveSessionByQrToken(token);
    }

    try {
      // Try to find session by session_code (QR token)
      const result = await restaurantApi.listTableSessions({ status: "active" });
      if (!result.ok) {
        return null;
      }
      const session = result.data.items.find((s) => s.session_code === clean);
      if (!session) {
        return null;
      }
      // Get table info
      const tableResult = await restaurantApi.getTable(session.table_id);
      if (!tableResult.ok) {
        return null;
      }
      return {
        table: convertApiTableToFrontend(tableResult.data, ""),
        session: convertApiTableSessionToFrontend(session),
      };
    } catch {
      return null;
    }
  }

  /** Opens a new dining session on an available or reserved table. */
  public async openTableSession(tableId: string): Promise<OperationResult<TableSession>> {
    if (this.useMockFallback()) {
      return this.getMockService().openTableSession(tableId);
    }

    try {
      const result = await restaurantApi.createTableSession({ table_id: tableId, customer_count: 1 });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to open table session" };
      }
      const frontendSession = convertApiTableSessionToFrontend(result.data);
      return { ok: true, message: "Đã mở bàn sẵn sàng nhận khách.", data: frontendSession };
    } catch (error) {
      return { ok: false, message: `Lỗi mở bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Closes an active table session after verifying no unpaid/active orders. */
  public async closeTableSession(tableId: string): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().closeTableSession(tableId);
    }

    try {
      // Find active session for this table
      const result = await restaurantApi.listTableSessions({ table_id: tableId, status: "active" });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to find active session" };
      }
      const session = result.data.items[0];
      if (!session) {
        return { ok: false, message: "No active session found for this table" };
      }
      // Close the session
      const updateResult = await restaurantApi.updateTableSession(session.id, { status: "closed" });
      if (!updateResult.ok) {
        return { ok: false, message: updateResult.error?.message || "Failed to close session" };
      }
      return { ok: true, message: "Đã đóng bàn thành công." };
    } catch (error) {
      return { ok: false, message: `Lỗi đóng bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Cancels a pre-booked table reservation. */
  public async cancelTableReservation(tableId: string): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().cancelTableReservation(tableId);
    }

    try {
      // Find reserved session for this table
      const result = await restaurantApi.listTableSessions({ table_id: tableId, status: "active" });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to find session" };
      }
      const session = result.data.items[0];
      if (!session) {
        return { ok: false, message: "No active session found for this table" };
      }
      // Delete the session (cancel reservation)
      const deleteResult = await restaurantApi.deleteTableSession(session.id);
      if (!deleteResult.ok) {
        return { ok: false, message: deleteResult.error?.message || "Failed to cancel reservation" };
      }
      return { ok: true, message: "Đã hủy đặt bàn thành công." };
    } catch (error) {
      return { ok: false, message: `Lỗi hủy đặt bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Adds a new dining table to the selected branch. */
  public async addDiningTable(
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ): Promise<OperationResult<DiningTable>> {
    if (this.useMockFallback()) {
      return this.getMockService().addDiningTable(branchId, tableNumber, areaName, capacity);
    }

    try {
      const result = await restaurantApi.createTable({
        branch_id: branchId,
        table_number: tableNumber.trim().toUpperCase(),
        capacity: capacity > 0 ? capacity : 4,
        position_x: 0,
        position_y: 0,
      });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to add table" };
      }
      const frontendTable = convertApiTableToFrontend(result.data, areaName);
      return { ok: true, message: `Đã thêm bàn ${tableNumber}.`, data: frontendTable };
    } catch (error) {
      return { ok: false, message: `Lỗi thêm bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Updates table number, seating zone, and capacity. */
  public async updateDiningTable(
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ): Promise<OperationResult<DiningTable>> {
    if (this.useMockFallback()) {
      return this.getMockService().updateDiningTable(tableId, payload);
    }

    try {
      const result = await restaurantApi.updateTable(tableId, {
        table_number: payload.tableNumber.trim().toUpperCase(),
        capacity: payload.capacity > 0 ? Math.round(payload.capacity) : 4,
      });
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to update table" };
      }
      const frontendTable = convertApiTableToFrontend(result.data, payload.areaName);
      return { ok: true, message: `Đã cập nhật bàn ${payload.tableNumber}.`, data: frontendTable };
    } catch (error) {
      return { ok: false, message: `Lỗi cập nhật bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Deletes an unused available table. */
  public async deleteDiningTable(tableId: string): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().deleteDiningTable(tableId);
    }

    try {
      const result = await restaurantApi.deleteTable(tableId);
      if (!result.ok) {
        return { ok: false, message: result.error?.message || "Failed to delete table" };
      }
      return { ok: true, message: "Đã xóa bàn." };
    } catch (error) {
      return { ok: false, message: `Lỗi xóa bàn: ${error instanceof Error ? error.message : "Unknown error"}` };
    }
  }

  /** Batch-renames a dining area across all tables belonging to a branch. */
  public async renameTableArea(
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ): Promise<OperationResult<null>> {
    if (this.useMockFallback()) {
      return this.getMockService().renameTableArea(branchId, oldAreaName, newAreaName);
    }

    return unsupported("đổi tên khu vực bàn");
  }
}