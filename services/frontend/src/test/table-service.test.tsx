import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { TableService } from "@/src/services/real-service/TableService";
import { restaurantApi } from "@/src/services/api";

/** Minimal success payload used as the mocked return value. */
const mockSuccess = { ok: true, message: "mock called" };

describe("TableService", () => {
  let tableService: TableService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    tableService = new TableService(() => false, () => mockService);
  });

  it("returns failure instead of calling mock for area rename", async () => {
    const spy = vi
      .spyOn(mockService, "renameTableArea")
      .mockResolvedValue(mockSuccess);

    const result = await tableService.renameTableArea("branch-1", "old", "new");

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });

  it("does not fabricate a QR session when the session list fails", async () => {
    const spy = vi
      .spyOn(mockService, "resolveSessionByQrToken")
      .mockReturnValue(null);
    vi.spyOn(restaurantApi, "listTableSessions").mockResolvedValue({
      ok: false,
      error: { status: 503, message: "offline" },
    });

    const result = await tableService.resolveSessionByQrToken("QR-123");

    expect(spy).not.toHaveBeenCalled();
    expect(result).toBeNull();
  });
});
