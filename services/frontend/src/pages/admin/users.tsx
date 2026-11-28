import { Plus, Shield } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { UserPermissionPanel } from "@/components/admin/UserPermissionPanel";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  CenteredFormDialog,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  PageContainer,
  SearchField,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type AccountStatus,
  PERMISSIONS,
  ROLE_DEFAULT_BITMASKS,
  type UserAccount,
  type UserRole,
} from "@/src/types/restaurant";
import { getRoleLabel } from "@/src/utils/formatters";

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

/**
 * IT Admin page managing user accounts, active/locked status, and 8-bit RBAC
 * permission matrix via interactive slide-over sheet.
 */
function AdminUsersPage(): React.JSX.Element {
  const { state, refreshState } = useRestaurant();

  const [query, setQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  const [rbacTarget, setRbacTarget] = useState<UserAccount | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>("CUSTOMER");
  const [draftMask, setDraftMask] = useState<number>(0);
  const [draftStatus, setDraftStatus] = useState<AccountStatus>("ACTIVE");

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newEmail, setNewEmail] = useState<string>("");
  const [newPhone, setNewPhone] = useState<string>("");
  const [newRole, setNewRole] = useState<UserRole>("CASHIER");
  const [userErrors, setUserErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const visibleUsers = state.users.filter((u) => {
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
  });

  /** Opens slide-over sheet loaded with chosen user's current bitmask. */
  function handleOpenRbacSheet(user: UserAccount): void {
    setRbacTarget(user);
    setDraftRole(user.role);
    setDraftMask(user.bitmask);
    setDraftStatus(user.status);
  }

  /** Toggles one permission bit inside the draft bitmask sum. */
  function togglePermissionBit(bit: number): void {
    setDraftMask((prev) => prev ^ bit);
  }

  /** Saves updated role, bitmask, and active lock status. */
  async function handleSaveRbac(): Promise<void> {
    if (!rbacTarget) {
      return;
    }
    const res = await restaurantService.updateUserRbac(
      rbacTarget.id,
      draftRole,
      draftMask,
      draftStatus,
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setRbacTarget(null);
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
    if (cleanEmail.length === 0 || !cleanEmail.includes("@")) {
      errs.set("email", "Vui lòng nhập địa chỉ email hợp lệ.");
    }
    if (newPhone.trim().length > 0 && newPhone.trim().length < 8) {
      errs.set("phone", "Số điện thoại phải có ít nhất 8 chữ số.");
    }
    if (errs.size > 0) {
      setUserErrors(errs);
      return;
    }

    const defaultBit =
      newRole === "ADMIN"
        ? ROLE_DEFAULT_BITMASKS.ADMIN
        : newRole === "CASHIER"
          ? ROLE_DEFAULT_BITMASKS.CASHIER
          : newRole === "KITCHEN"
            ? ROLE_DEFAULT_BITMASKS.KITCHEN
            : newRole === "MANAGER"
              ? ROLE_DEFAULT_BITMASKS.MANAGER
              : newRole === "MARKETING"
                ? ROLE_DEFAULT_BITMASKS.MARKETING
                : ROLE_DEFAULT_BITMASKS.CUSTOMER;
    const res = await restaurantService.createUserAccount({
      fullName: newName,
      email: cleanEmail,
      phone: newPhone,
      role: newRole,
      bitmask: defaultBit,
      branchId: state.activeBranchId || null,
    });
    if (!res.ok) {
      setUserErrors(new Map([["email", res.message]]));
      return;
    }
    setCreateOpen(false);
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setUserErrors(new Map<string, string>());
    refreshState();
  }

  return (
    <BackofficeLayout
      sectionTitle="Phân quyền RBAC"
      requiredBit={PERMISSIONS.USER_WRITE}
    >
      <PageContainer>
        {rbacTarget !== null ? (
          <UserPermissionPanel
            user={rbacTarget}
            draftRole={draftRole}
            onDraftRoleChange={setDraftRole}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftMask={draftMask}
            onToggleBit={togglePermissionBit}
            onBack={() => setRbacTarget(null)}
            onSave={handleSaveRbac}
          />
        ) : (
          <Stack gap="lg">
            <Card>
              <CardHeader>
                <InlineRow justify="between">
                  <CardTitle>
                    Danh sách Tài khoản
                    {visibleUsers.length > 0 ? ` (${visibleUsers.length})` : ""}
                  </CardTitle>
                  <InlineRow>
                    <SearchField
                      placeholder="Tìm họ tên hoặc email..."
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
                        <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                        <SelectItem value="CASHIER">
                          Nhân viên phục vụ
                        </SelectItem>
                        <SelectItem value="KITCHEN">Bếp (Đơn hàng)</SelectItem>
                        <SelectItem value="MANAGER">Quản lý</SelectItem>
                        <SelectItem value="MARKETING">Marketing</SelectItem>
                        <SelectItem value="ADMIN">Quản trị HTTT</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={() => setCreateOpen(true)}>
                      <Plus />
                      Tạo tài khoản nhân viên
                    </Button>
                  </InlineRow>
                </InlineRow>
              </CardHeader>
              <CardContent>
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Họ và tên</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Vai trò</TableHead>
                        <TableHead>Bitmask</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Phân quyền</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleUsers.map((usr) => (
                        <TableRow key={usr.id}>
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
                            <Badge variant="secondary">{usr.bitmask}</Badge>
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
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenRbacSheet(usr)}
                            >
                              <Shield />
                              Phân quyền
                            </Button>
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

      <CenteredFormDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setUserErrors(new Map<string, string>());
          }
        }}
        title="Tạo tài khoản nhân viên"
        footer={<Button onClick={handleCreateUser}>Tạo tài khoản</Button>}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="u-name">Họ và tên</Label>
            <Input
              id="u-name"
              aria-invalid={Boolean(userErrors.get("name"))}
              placeholder="Nhập họ và tên..."
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setUserErrors((prev) => {
                  const next = new Map(prev);
                  next.delete("name");
                  return next;
                });
              }}
            />
            <FormFieldError message={userErrors.get("name")} />
          </Stack>
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="u-email">Email</Label>
              <Input
                id="u-email"
                type="email"
                aria-invalid={Boolean(userErrors.get("email"))}
                placeholder="Nhập địa chỉ email..."
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  setUserErrors((prev) => {
                    const next = new Map(prev);
                    next.delete("email");
                    return next;
                  });
                }}
              />
              <FormFieldError message={userErrors.get("email")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="u-phone">Số điện thoại</Label>
              <Input
                id="u-phone"
                aria-invalid={Boolean(userErrors.get("phone"))}
                placeholder="Nhập số điện thoại..."
                value={newPhone}
                onChange={(e) => {
                  setNewPhone(e.target.value);
                  setUserErrors((prev) => {
                    const next = new Map(prev);
                    next.delete("phone");
                    return next;
                  });
                }}
              />
              <FormFieldError message={userErrors.get("phone")} />
            </Stack>
          </FormTwoColGrid>
          <Stack gap="xs">
            <Label>Vai trò khởi tạo</Label>
            <FullWidthSelectBox>
              <Select
                value={newRole}
                onValueChange={(v) => setNewRole(parseRoleValue(v))}
              >
                <SelectTrigger>
                  <SelectValue>{getRoleLabel(newRole)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASHIER">Nhân viên phục vụ</SelectItem>
                  <SelectItem value="KITCHEN">Bếp (Đơn hàng)</SelectItem>
                  <SelectItem value="MANAGER">Quản lý</SelectItem>
                  <SelectItem value="MARKETING">Marketing</SelectItem>
                  <SelectItem value="ADMIN">Quản trị HTTT</SelectItem>
                  <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
          </Stack>
        </Stack>
      </CenteredFormDialog>
    </BackofficeLayout>
  );
}

export default AdminUsersPage;
