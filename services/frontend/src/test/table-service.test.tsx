import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restaurantApi } from "@/src/services/api";
import { TableService } from "@/src/services/real-service/TableService";

describe("TableService", () => {
  let tableService: TableService;

  beforeEach(() => {
    tableService = new TableService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renames matching tables in a branch area via restaurantApi", async () => {
    vi.spyOn(restaurantApi, "listTables").mockResolvedValue({
      ok: true,
      data: [
        {
          id: "t-1",
          branch_id: "br-1",
          table_number: "B01",
          area_name: "Tầng 1",
          capacity: 4,
          status: "AVAILABLE",
        },
        {
          id: "t-2",
          branch_id: "br-1",
          table_number: "B02",
          area_name: "VIP",
          capacity: 6,
          status: "AVAILABLE",
        },
      ],
    });
    const updateSpy = vi
      .spyOn(restaurantApi, "updateTable")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "t-1",
          branch_id: "br-1",
          table_number: "B01",
          area_name: "Sảnh chính",
          capacity: 4,
          status: "AVAILABLE",
        },
      });

    const result = await tableService.renameTableArea(
      "br-1",
      "Tầng 1",
      "Sảnh chính",
    );

    expect(result.ok).toBe(true);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith("t-1", { area_name: "Sảnh chính" });
  });

  it("does not fabricate a QR session when the session list fails", async () => {
    vi.spyOn(restaurantApi, "listTableSessions").mockResolvedValue({
      ok: false,
      error: { status: 503, message: "offline" },
    });

    const result = await tableService.resolveSessionByQrToken("QR-123");

    expect(result).toBeNull();
  });

  it("resolves a valid anti-IDOR QR token to table and session", async () => {
    // Simulate a logged-in staff user so the code calls getTable for the real table number
    window.sessionStorage.setItem("activeUser", JSON.stringify({ role: "CASHIER" }));

    vi.spyOn(restaurantApi, "listTableSessions").mockResolvedValue({
      ok: true,
      data: [
        {
          id: "sess-9",
          branch_id: "br-1",
          table_id: "tbl-9",
          qr_token: "QR-VALID",
          status: "OPEN",
          opened_at: "2026-11-28T09:00:00Z",
        },
      ],
    });
    vi.spyOn(restaurantApi, "getTable").mockResolvedValue({
      ok: true,
      data: {
        id: "tbl-9",
        branch_id: "br-1",
        table_number: "B09",
        area_name: "Tầng 1",
        capacity: 4,
        status: "OCCUPIED",
      },
    });

    const result = await tableService.resolveSessionByQrToken("QR-VALID");

    expect(result).not.toBeNull();
    expect(result?.table.tableNumber).toBe("B09");
    expect(result?.session.qrToken).toBe("QR-VALID");
  });
});
