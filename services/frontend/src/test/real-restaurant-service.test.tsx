import { describe, expect, it, vi } from "vitest";
import { apiClient } from "@/src/services/api";
import { RealRestaurantService } from "@/src/services/RealRestaurantService";

describe("RealRestaurantService", () => {
  it("uses mock fallback after a failed health check", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("offline"));

    const service = new RealRestaurantService();
    await service.refreshApiHealth();

    const result = await service.renameTableArea("b1", "old", "new");

    expect(service.isUsingMockFallback()).toBe(true);
    expect(result.ok).toBe(true);
  });
});
