import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockRestaurantService } from "@/src/services/MockRestaurantService";
import { UserService } from "@/src/services/real-service/UserService";

/** Minimal failure payload used as the mocked return value. */
const mockSuccess = { ok: true, message: "mock called" };

describe("UserService", () => {
  let userService: UserService;
  let mockService: MockRestaurantService;

  beforeEach(() => {
    mockService = new MockRestaurantService();
    userService = new UserService(() => false, () => mockService);
  });

  it("returns failure instead of calling mock for user creation", async () => {
    const spy = vi
      .spyOn(mockService, "createUserAccount")
      .mockResolvedValue(mockSuccess);

    const result = await userService.createUserAccount({
      fullName: "New User",
      email: "new@example.com",
      phone: "0123456789",
      role: "CASHIER",
      bitmask: 1,
    });

    expect(spy).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
