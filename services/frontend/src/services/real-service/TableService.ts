/**
 * Real Restaurant Service - Table & Session Operations backed by Phase 2
 * `restaurant-service` `/api/v1/tables` and `/api/v1/table-sessions`.
 */

import { restaurantApi } from "../api/restaurant";
import type {
  DiningTable,
  OperationResult,
  ResolvedQrSession,
  TableSession,
} from "./types";
import { convertApiTable, convertApiTableSession } from "./utils";

/** Dining table floor map and anti-IDOR QR table session service. */
export class TableService {
  /** Resolves a public opaque QR token to its active table and session. */
  public async resolveSessionByQrToken(
    token: string,
  ): Promise<ResolvedQrSession | null> {
    const clean = token.trim();
    if (clean.length === 0) {
      return null;
    }
    const sessionsRes = await restaurantApi.listTableSessions({
      qr_token: clean,
      status: "OPEN",
    });
    if (!sessionsRes.ok || sessionsRes.data.length === 0) {
      return null;
    }
    const apiSession = sessionsRes.data[0];
    if (!apiSession) {
      return null;
    }
    const hasStaffSession =
      typeof window !== "undefined" &&
      Boolean(
        window.sessionStorage.getItem("activeUser") ??
          window.localStorage.getItem("activeUser") ??
          window.localStorage.getItem("accessToken"),
      );
    const tableRes = hasStaffSession
      ? await restaurantApi.getTable(apiSession.table_id)
      : { ok: false as const };
    const table: DiningTable = tableRes.ok
      ? convertApiTable(tableRes.data, apiSession.id)
      : {
          id: apiSession.table_id,
          branchId: apiSession.branch_id,
          tableNumber: apiSession.table_id.slice(0, 6),
          areaName: "",
          capacity: 4,
          status: "OCCUPIED",
          activeSessionId: apiSession.id,
        };
    return {
      table,
      session: convertApiTableSession(apiSession),
    };
  }

  /** Opens a new dining session for a table and issues an anti-IDOR QR token. */
  public async openTableSession(
    tableId: string,
  ): Promise<OperationResult<TableSession>> {
    const tableRes = await restaurantApi.getTable(tableId);
    if (!tableRes.ok) {
      return { ok: false, message: tableRes.error.message };
    }
    const res = await restaurantApi.openTableSession({
      table_id: tableId,
      branch_id: tableRes.data.branch_id,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã mở phiên bàn ${tableRes.data.table_number}.`,
      data: convertApiTableSession(res.data),
    };
  }

  /** Closes the currently active dining session on a table. */
  public async closeTableSession(
    tableId: string,
  ): Promise<OperationResult<null>> {
    const openSessions = await restaurantApi.listTableSessions({
      table_id: tableId,
      status: "OPEN",
    });
    if (!openSessions.ok) {
      return { ok: false, message: openSessions.error.message };
    }
    const active = openSessions.data[0];
    if (!active) {
      return { ok: false, message: "Bàn này hiện không có phiên đang mở." };
    }
    const res = await restaurantApi.closeTableSession(active.id);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã đóng phiên bàn thành công.", data: null };
  }

  /** Releases a reserved dining table back to AVAILABLE state. */
  public async cancelTableReservation(
    tableId: string,
  ): Promise<OperationResult<null>> {
    const res = await restaurantApi.updateTable(tableId, {
      status: "AVAILABLE",
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã hủy đặt trước bàn thành công.", data: null };
  }

  /** Adds a new dining table to a branch floor map. */
  public async addDiningTable(
    branchId: string,
    tableNumber: string,
    areaName: string,
    capacity: number,
  ): Promise<OperationResult<DiningTable>> {
    const res = await restaurantApi.createTable({
      branch_id: branchId,
      table_number: tableNumber.trim(),
      area_name: areaName.trim() || "Tầng 1",
      capacity,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo bàn ${res.data.table_number}.`,
      data: convertApiTable(res.data, null, areaName),
    };
  }

  /** Updates table metadata (number, area name, seating capacity). */
  public async updateDiningTable(
    tableId: string,
    payload: {
      readonly tableNumber: string;
      readonly areaName: string;
      readonly capacity: number;
    },
  ): Promise<OperationResult<DiningTable>> {
    const res = await restaurantApi.updateTable(tableId, {
      table_number: payload.tableNumber.trim(),
      area_name: payload.areaName.trim(),
      capacity: payload.capacity,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã cập nhật bàn ${res.data.table_number}.`,
      data: convertApiTable(res.data, null, payload.areaName),
    };
  }

  /** Soft-deletes a dining table. */
  public async deleteDiningTable(
    tableId: string,
  ): Promise<OperationResult<null>> {
    const res = await restaurantApi.deleteTable(tableId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "Đã xóa bàn khỏi sơ đồ.", data: null };
  }

  /** Renames a seating zone across all tables in a branch. */
  public async renameTableArea(
    branchId: string,
    oldAreaName: string,
    newAreaName: string,
  ): Promise<OperationResult<null>> {
    const trimmedNew = newAreaName.trim();
    if (trimmedNew.length === 0) {
      return { ok: false, message: "Tên khu vực mới không được để trống." };
    }
    const listRes = await restaurantApi.listTables({ branch_id: branchId });
    if (!listRes.ok) {
      return { ok: false, message: listRes.error.message };
    }
    const targets = listRes.data.filter(
      (t) => (t.area_name?.trim() || "Tầng 1") === oldAreaName.trim(),
    );
    await Promise.all(
      targets.map((t) =>
        restaurantApi.updateTable(t.id, { area_name: trimmedNew }),
      ),
    );
    return {
      ok: true,
      message: `Đã đổi tên khu vực sang ${trimmedNew} (${targets.length} bàn).`,
      data: null,
    };
  }
}
