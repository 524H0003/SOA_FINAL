import { beforeEach, describe, expect, it } from "vitest";
import { UserService } from "@/src/services/real-service/UserService";

describe("UserService", () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
  });

  it("returns failure for user creation (not implemented)", async () => {
    const result = await userService.createUserAccount({
      fullName: "New User",
      email: "new@example.com",
      phone: "0123456789",
      role: "CASHIER",
      bitmask: 1,
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain("chưa được triển khai");
  });
});
