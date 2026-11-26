import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import {
  type AccountStatus,
  type UserAccount,
  type UserRole,
} from "@/src/types/restaurant";
import {
  PERMISSION_LIST,
  getRoleLabel,
  hasBitPermission,
} from "@/src/utils/formatters";

/** Props for the full-screen RBAC Permission Matrix editor. */
export interface UserPermissionPanelProps {
  /** Target user account being configured. */
  readonly user: UserAccount;
  /** Draft primary role. */
  readonly draftRole: UserRole;
  /** Updates draft primary role. */
  readonly onDraftRoleChange: (role: UserRole) => void;
  /** Draft account active/locked status. */
  readonly draftStatus: AccountStatus;
  /** Updates draft account status. */
  readonly onDraftStatusChange: (status: AccountStatus) => void;
  /** Draft 8-bit permission bitmask. */
  readonly draftMask: number;
  /** Toggles one permission bit in draftMask. */
  readonly onToggleBit: (bit: number) => void;
  /** Returns to user directory list without saving. */
  readonly onBack: () => void;
  /** Saves permission changes into database. */
  readonly onSave: () => void;
}

/**
 * Compact, spacious full-screen RBAC permission matrix editor without filler
 * copy, aligning role, lock switch, and 8-bit matrix cleanly.
 */
export function UserPermissionPanel({
  user,
  draftRole,
  onDraftRoleChange,
  draftStatus,
  onDraftStatusChange,
  draftMask,
  onToggleBit,
  onBack,
  onSave,
}: UserPermissionPanelProps): React.JSX.Element {
  return (
    <Stack gap="lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Quay lại danh sách
        </Button>
        <Button size="lg" onClick={onSave}>
          <CheckCircle2 />
          Lưu thay đổi phân quyền
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div
            className={
              "flex flex-col md:flex-row md:items-center " +
              "justify-between gap-4"
            }
          >
            <Stack gap="xs">
              <CardTitle>{user.fullName}</CardTitle>
              <MutedText>{user.email}</MutedText>
            </Stack>

            <InlineRow>
              <InlineRow>
                <Label>Vai trò</Label>
                <Select
                  value={draftRole}
                  onValueChange={(v) => {
                    if (
                      v === "CUSTOMER" ||
                      v === "CASHIER" ||
                      v === "KITCHEN" ||
                      v === "MANAGER" ||
                      v === "MARKETING" ||
                      v === "ADMIN"
                    ) {
                      onDraftRoleChange(v);
                    }
                  }}
                >
                  <SelectTrigger size="sm">
                    <SelectValue>{getRoleLabel(draftRole)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                    <SelectItem value="CASHIER">Nhân viên phục vụ</SelectItem>
                    <SelectItem value="KITCHEN">Bếp (Đơn hàng)</SelectItem>
                    <SelectItem value="MANAGER">Quản lý</SelectItem>
                    <SelectItem value="MARKETING">Marketing</SelectItem>
                    <SelectItem value="ADMIN">Quản trị HTTT</SelectItem>
                  </SelectContent>
                </Select>
              </InlineRow>

              <InlineRow>
                <Label>Khóa tài khoản</Label>
                <Switch
                  checked={draftStatus === "LOCKED"}
                  onCheckedChange={(locked) =>
                    onDraftStatusChange(locked ? "LOCKED" : "ACTIVE")
                  }
                />
              </InlineRow>

              <Badge>Bitmask: {draftMask}</Badge>
            </InlineRow>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PERMISSION_LIST.map((perm) => (
              <SurfaceBox key={perm.code}>
                <InlineRow justify="between">
                  <Stack gap="xs">
                    <strong>
                      {perm.label} (Bit {perm.bit})
                    </strong>
                    <MutedText>{perm.description}</MutedText>
                  </Stack>
                  <Switch
                    checked={hasBitPermission(draftMask, perm.bit)}
                    onCheckedChange={() => onToggleBit(perm.bit)}
                  />
                </InlineRow>
              </SurfaceBox>
            ))}
          </div>
        </CardContent>
      </Card>
    </Stack>
  );
}
