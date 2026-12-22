import { Plus, Shield, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateUserDialog } from "@/src/components/admin/CreateUserDialog";
import { DeleteUserDialog } from "@/src/components/admin/DeleteUserDialog";
import { UserPermissionPanel } from "@/src/components/admin/UserPermissionPanel";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  InlineRow,
  LargeTableBox,
  PageContainer,
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import {
  type AccountStatus,
  PERMISSIONS,
  ROLE_DEFAULT_BITMASKS,
  type UserAccount,
  type UserRole,
} from "@/src/types/restaurant";
import { getRoleLabel, hasBitPermission } from "@/src/utils/formatters";

/** Resolves valid role label safely without type assertion. */
function parseRoleValue(val: string | null): UserRole {
  switch (val) {
    case "CUSTOMER":
    case "CASHIER":
    case "KITCHEN":
    case "MANAGER":
    case "MARKETING":
    case "ADMIN":
      return val;
    default:
      return "CUSTOMER";
  }
}

/** Maps UserRole safely without dynamic property indexing. */
function getDefaultBitmaskForRole(role: UserRole): number {
  switch (role) {
    case "CUSTOMER":
      return ROLE_DEFAULT_BITMASKS.CUSTOMER;
    case "CASHIER":
      return ROLE_DEFAULT_BITMASKS.CASHIER;
    case "KITCHEN":
      return ROLE_DEFAULT_BITMASKS.KITCHEN;
    case "MARKETING":
      return ROLE_DEFAULT_BITMASKS.MARKETING;
    case "MANAGER":
      return ROLE_DEFAULT_BITMASKS.MANAGER;
    case "ADMIN":
      return ROLE_DEFAULT_BITMASKS.ADMIN;
  }
}

/**
 * IT Admin page managing user accounts, active/locked status, and 8-bit RBAC
 * permission matrix via interactive slide-over sheet.
 */
function AdminUsersPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const [query, setQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  const [rbacTarget, setRbacTarget] = useState<UserAccount | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>("CUSTOMER");
  const [draftMask, setDraftMask] = useState<number>(0);
  const [draftStatus, setDraftStatus] = useState<AccountStatus>("ACTIVE");
  const [resetPassword, setResetPassword] = useState<string>("");

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [newName, setNewName] = useState<string>("");
  const [newEmail, setNewEmail] = useState<string>("");
  const [newPhone, setNewPhone] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [newRole, setNewRole] = useState<UserRole>("CASHIER");
  const [userErrors, setUserErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const roleOrder: Record<UserRole, number> = {
    ADMIN: 0,
    MANAGER: 1,
    MARKETING: 2,
    CASHIER: 3,
    KITCHEN: 4,
    CUSTOMER: 5,
  };

  const visibleUsers = state.users
    .filter((u) => {
      if (u.role === "CUSTOMER") {
        return false;
      }
      const roleOk = roleFilter === "ALL" || u.role === roleFilter;
      if (!roleOk) {
        return false;
      }
      const q = query.trim().toLowerCase();
      return (
        q.length === 0 ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role]);

  /** Opens slide-over sheet loaded with chosen user's current bitmask. */
  function handleOpenRbacSheet(user: UserAccount): void {
    setRbacTarget(user);
    setDraftRole(user.role);
    setDraftMask(user.bitmask);
    setDraftStatus(user.status);
    setResetPassword("");
  }

  /** Toggles one editable permission bit inside the draft bitmask sum. */
  function togglePermissionBit(bit: number): void {
    if (bit === PERMISSIONS.USER_READ) {
      return;
    }
    if (draftRole === "ADMIN" && bit === PERMISSIONS.USER_WRITE) {
      return;
    }
    setDraftMask((prev) => prev ^ bit);
  }

  /**
   * Saves updated role, bitmask, active lock status, and optional password
   * reset.
   */
  async function handleSaveRbac(): Promise<void> {
    if (!rbacTarget) {
      return;
    }
    const cleanReset = resetPassword.trim();
    if (cleanReset.length > 0 && cleanReset.length < 8) {
      toast.error("Mật khẩu mới phải có tối thiểu 8 ký tự.");
      return;
    }
    // Prevent admin from changing their own role
    const isSelf = rbacTarget.id === currentUser.id;
    if (isSelf && draftRole !== rbacTarget.role) {
      toast.error("Không thể tự thay đổi vai trò của chính mình.");
      return;
    }
    const effectiveMask =
      draftMask |
      PERMISSIONS.USER_READ |
      (draftRole === "ADMIN" ? PERMISSIONS.USER_WRITE : 0);
    const effectiveStatus: AccountStatus =
      draftRole === "ADMIN" || rbacTarget.id === currentUser.id
        ? "ACTIVE"
        : draftStatus;
    const res = await restaurantService.updateUserRbac(
      rbacTarget.id,
      draftRole,
      effectiveMask,
      effectiveStatus,
      cleanReset || undefined,
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setRbacTarget(null);
    setResetPassword("");
    refreshState();
    toast.success(res.message);
  }

  /** Validates inline fields and creates a new staff user account. */
  async function handleCreateUser(): Promise<void> {
    const errs = new Map<string, string>();
    const cleanEmail = newEmail.trim().toLowerCase();
    if (newName.trim().length === 0) {
      errs.set("name", "Vui lòng nhập họ và tên.");
    }
    if (cleanEmail.length < 3) {
      errs.set("email", "Tên đăng nhập phải có ít nhất 3 ký tự.");
    }
    if (newPhone.trim().length > 0 && newPhone.trim().length < 8) {
      errs.set("phone", "Số điện thoại phải có ít nhất 8 chữ số.");
    }
    if (newPassword.trim().length < 8) {
      errs.set("password", "Mật khẩu khởi tạo tối thiểu 8 ký tự.");
    }
    if (errs.size > 0) {
      setUserErrors(errs);
      return;
    }

    const defaultBit = getDefaultBitmaskForRole(newRole);
    const res = await restaurantService.createUserAccount({
      fullName: newName,
      email: cleanEmail,
      phone: newPhone,
      password: newPassword.trim(),
      role: newRole,
      bitmask: defaultBit,
    });
    if (!res.ok) {
      const lowerMsg = res.message.toLowerCase();
      if (
        lowerMsg.includes("phone") ||
        lowerMsg.includes("điện thoại") ||
        lowerMsg.includes("sđt")
      ) {
        setUserErrors(new Map([["phone", res.message]]));
      } else {
        setUserErrors(new Map([["email", res.message]]));
      }
      return;
    }
    setCreateOpen(false);
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setNewPassword("");
    setUserErrors(new Map<string, string>());
    refreshState();
  }

  const canWriteUsers = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.USER_WRITE,
  );

  return (
    <BackofficeLayout
      sectionTitle="Tài khoản & Phân quyền"
      requiredBit={PERMISSIONS.USER_WRITE}
    >
      <PageContainer>
        {rbacTarget !== null ? (
          <UserPermissionPanel
            user={rbacTarget}
            draftRole={draftRole}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftMask={draftMask}
            onToggleBit={togglePermissionBit}
            onBack={() => setRbacTarget(null)}
            onSave={handleSaveRbac}
            canEdit={canWriteUsers}
            isSelf={rbacTarget.id === currentUser.id}
            resetPassword={resetPassword}
            onResetPasswordChange={setResetPassword}
          />
        ) : (
          <Stack gap="lg">
            <Card>
              <CardHeader>
                <InlineRow justify="between">
                  <CardTitle>Danh sách Tài khoản</CardTitle>
                  <InlineRow>
                    <SearchField
                      placeholder="Tìm họ tên hoặc tên đăng nhập..."
                      value={query}
                      onChange={setQuery}
                    />
                    <Select
                      value={roleFilter}
                      onValueChange={(v) => {
                        if (v !== null) {
                          setRoleFilter(v);
                        }
                      }}
                    >
                      <SelectTrigger size="sm" aria-label="Lọc vai trò">
                        <SelectValue>
                          {roleFilter === "ALL"
                            ? "Tất cả vai trò"
                            : getRoleLabel(parseRoleValue(roleFilter))}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tất cả vai trò</SelectItem>
                        <SelectItem value="CASHIER">
                          Nhân viên phục vụ
                        </SelectItem>
                        <SelectItem value="KITCHEN">Bếp (Đơn hàng)</SelectItem>
                        <SelectItem value="MANAGER">Quản lý</SelectItem>
                        <SelectItem value="MARKETING">Marketing</SelectItem>
                        <SelectItem value="ADMIN">Quản trị Hệ thống</SelectItem>
                      </SelectContent>
                    </Select>
                    {canWriteUsers ? (
                      <Button onClick={() => setCreateOpen(true)}>
                        <Plus />
                        Tạo tài khoản nhân viên
                      </Button>
                    ) : null}
                  </InlineRow>
                </InlineRow>
              </CardHeader>
              <CardContent>
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã NV</TableHead>
                        <TableHead>Họ và tên</TableHead>
                        <TableHead>Tên đăng nhập</TableHead>
                        <TableHead>Vai trò</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleUsers.map((usr) => (
                        <TableRow key={usr.id}>
                          <TableCell>
                            <Badge variant="outline">
                              NV-{usr.id.slice(0, 6).toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <strong>{usr.fullName}</strong>
                          </TableCell>
                          <TableCell>{usr.email}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {getRoleLabel(usr.role)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                usr.status === "ACTIVE"
                                  ? "default"
                                  : "destructive"
                              }
                            >
                              {usr.status === "ACTIVE"
                                ? "Hoạt động"
                                : "Đã khóa"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <InlineRow gap="xs">
                              {usr.role === "CUSTOMER" ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    const nextStatus =
                                      usr.status === "ACTIVE"
                                        ? "LOCKED"
                                        : "ACTIVE";
                                    const res =
                                      await restaurantService.updateUserRbac(
                                        usr.id,
                                        usr.role,
                                        usr.bitmask,
                                        nextStatus,
                                      );
                                    if (!res.ok) {
                                      toast.error(res.message);
                                      return;
                                    }
                                    toast.success(
                                      nextStatus === "LOCKED"
                                        ? `Đã khóa tài khoản ${usr.fullName}.`
                                        : `Đã mở khóa tài khoản ${usr.fullName}.`,
                                    );
                                    refreshState();
                                  }}
                                >
                                  {usr.status === "ACTIVE"
                                    ? "Khóa tài khoản"
                                    : "Mở khóa"}
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenRbacSheet(usr)}
                                >
                                  <Shield />
                                  Phân quyền
                                </Button>
                              )}
                              {canWriteUsers && usr.role !== "ADMIN" ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={usr.id === currentUser.id}
                                  aria-label={`Xóa ${usr.fullName}`}
                                  onClick={() => setDeleteTarget(usr)}
                                >
                                  <Trash2 />
                                </Button>
                              ) : null}
                            </InlineRow>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              </CardContent>
            </Card>
          </Stack>
        )}
      </PageContainer>

      <DeleteUserDialog
        deleteTarget={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={refreshState}
      />

      <CreateUserDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setUserErrors(new Map<string, string>());
          }
        }}
        newName={newName}
        onNameChange={setNewName}
        newEmail={newEmail}
        onEmailChange={setNewEmail}
        newPhone={newPhone}
        onPhoneChange={setNewPhone}
        newPassword={newPassword}
        onPasswordChange={setNewPassword}
        newRole={newRole}
        onRoleChange={(v) => setNewRole(parseRoleValue(v))}
        errors={userErrors}
        onClearError={(key) =>
          setUserErrors((prev) => {
            const next = new Map(prev);
            next.delete(key);
            return next;
          })
        }
        onSubmit={handleCreateUser}
      />
    </BackofficeLayout>
  );
}

export default AdminUsersPage;
