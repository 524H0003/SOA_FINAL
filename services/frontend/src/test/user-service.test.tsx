import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminApi } from "@/src/services/api";
import { UserService } from "@/src/services/real-service/UserService";
import { ROLE_DEFAULT_BITMASKS } from "@/src/types/restaurant";
import { backendRoleToFrontend, getRoleLabel } from "@/src/utils/formatters";

describe("UserService (16-bit RBAC)", () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps CASHIER to canonical backend WAITER_CASHIER with 16-bit bitmask", async () => {
    const spy = vi.spyOn(adminApi, "createUser").mockResolvedValue({
      ok: true,
      data: {
        id: "usr-1",
        email: "new@hotpot.vn",
        full_name: "New Cashier",
        phone: "0901234567",
        role_name: "WAITER_CASHIER",
        permissions_bitmask: ROLE_DEFAULT_BITMASKS.CASHIER,
        is_active: true,
      },
    });

    const result = await userService.createUserAccount({
      fullName: "New Cashier",
      email: "new@hotpot.vn",
      phone: "0901234567",
      role: "CASHIER",
      bitmask: ROLE_DEFAULT_BITMASKS.CASHIER,
    });

    expect(result.ok).toBe(true);
    expect(result.data?.role).toBe("CASHIER");
    expect(result.data?.bitmask).toBe(73);
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        role_name: "WAITER_CASHIER",
      }),
    );
    expect(spy.mock.calls[0]?.[0]).not.toHaveProperty("permissions_bitmask");
  });

  it("updates staff role and lock status via separate adminApi endpoints", async () => {
    const assignRoleSpy = vi
      .spyOn(adminApi, "assignUserRole")
      .mockResolvedValue({
        ok: true,
        data: {
          id: "usr-2",
          email: "admin@hotpot.vn",
          full_name: "IT Admin",
          role_name: "IT_ADMIN",
          permissions_bitmask: ROLE_DEFAULT_BITMASKS.ADMIN,
          is_active: true,
        },
      });
    const updateRoleSpy = vi.spyOn(adminApi, "updateRole").mockResolvedValue({
      ok: true,
      data: {
        role_name: "IT_ADMIN",
        role_bitmask: ROLE_DEFAULT_BITMASKS.ADMIN,
      },
    });
    const updateRoleSpy = vi.spyOn(adminApi, "updateRole").mockResolvedValue({
      ok: true,
      data: {
        role_name: "IT_ADMIN",
        role_bitmask: ROLE_DEFAULT_BITMASKS.ADMIN,
      },
    });
    const updateUserSpy = vi.spyOn(adminApi, "updateUser").mockResolvedValue({
      ok: true,
      data: {
        id: "usr-2",
        email: "admin@hotpot.vn",
        full_name: "IT Admin",
        role_name: "IT_ADMIN",
        permissions_bitmask: ROLE_DEFAULT_BITMASKS.ADMIN,
        is_active: false,
      },
    });

    const result = await userService.updateUserRbac(
      "usr-2",
      "ADMIN",
      ROLE_DEFAULT_BITMASKS.ADMIN,
      "LOCKED",
    );

    expect(result.ok).toBe(true);
    expect(assignRoleSpy).toHaveBeenCalledWith("usr-2", {
      role_name: "IT_ADMIN",
    });
    expect(updateRoleSpy).toHaveBeenCalledWith("IT_ADMIN", {
      role_bitmask: ROLE_DEFAULT_BITMASKS.ADMIN,
    });
    expect(updateUserSpy).toHaveBeenCalledWith("usr-2", {
      status: "suspended",
    });
  });

  it("maps SUPER_ADMIN to ADMIN and renders KITCHEN as Nhân viên bếp", () => {
    expect(backendRoleToFrontend("SUPER_ADMIN")).toBe("ADMIN");
    expect(getRoleLabel("KITCHEN")).toBe("Nhân viên bếp");
  });
});
