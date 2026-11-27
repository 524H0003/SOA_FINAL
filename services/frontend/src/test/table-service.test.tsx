import { beforeEach, describe, expect, it, vi } from "vitest";
import { TableService } from "@/src/services/real-service/TableService";
import { restaurantApi } from "@/src/services/api";

describe("TableService", () => {
  let tableService: TableService;

  beforeEach(() => {
    tableService = new TableService();
  });

  it("returns failure for area rename (not implemented)", async () => {
    const result = await tableService.renameTableArea("branch-1", "old", "new");

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("does not fabricate a QR session when the session list fails", async () => {
    vi.spyOn(restaurantApi, "listTableSessions").mockResolvedValue({
      ok: false,
      error: { status: 503, message: "offline" },
    });

    const result = await tableService.resolveSessionByQrToken("QR-123");

    expect(result).toBeNull();
  });
});
