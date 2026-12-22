import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import {
  type AccountStatus,
  PERMISSIONS,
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
  /** Whether current viewer has USER_WRITE permission to edit RBAC. */
  readonly canEdit?: boolean;
  /** Whether the target user is the currently signed-in admin. */
  readonly isSelf?: boolean;
  /** Optional new password draft for admin password reset. */
  readonly resetPassword?: string;
  /** Updates resetPassword draft. */
  readonly onResetPasswordChange?: (password: string) => void;
}

/**
 * Compact, spacious full-screen RBAC permission matrix editor without filler
 * copy, aligning role, lock switch, and 8-bit matrix cleanly.
 */
export function UserPermissionPanel({
  user,
  draftRole,
  draftStatus,
  onDraftStatusChange,
  draftMask,
  onToggleBit,
  onBack,
  onSave,
  canEdit = true,
  isSelf = false,
  resetPassword = "",
  onResetPasswordChange,
}: UserPermissionPanelProps): React.JSX.Element {
  return (
    <Stack gap="lg">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Quay lại danh sách
        </Button>
        {canEdit ? (
          <Button size="lg" onClick={onSave}>
            <CheckCircle2 />
            Lưu thay đổi phân quyền
          </Button>
        ) : null}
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
                <Badge variant="outline">{getRoleLabel(draftRole)}</Badge>
                {isSelf && draftRole === "ADMIN" && (
                  <span className="text-xs text-amber-600 dark:text-amber-400 ml-2">
                    (Không thể tự thay đổi vai trò ADMIN)
                  </span>
                )}
              </InlineRow>

              {draftRole !== "ADMIN" && !isSelf ? (
                <InlineRow>
                  <Label>Khóa tài khoản</Label>
                  <Switch
                    disabled={!canEdit}
                    checked={draftStatus === "LOCKED"}
                    onCheckedChange={(locked) =>
                      onDraftStatusChange(locked ? "LOCKED" : "ACTIVE")
                    }
                  />
                </InlineRow>
              ) : (
                isSelf && draftRole === "ADMIN" && (
                  <InlineRow>
                    <Label>Khóa tài khoản</Label>
                    <Badge variant="secondary">Bảo vệ</Badge>
                    <span className="text-xs text-amber-600 dark:text-amber-400 ml-2">
                      (Không thể tự khóa tài khoản)
                    </span>
                  </InlineRow>
                )
              )}
            </InlineRow>
          </div>
        </CardHeader>

        <CardContent>
          <Stack gap="md">
            {canEdit && onResetPasswordChange ? (
              <SurfaceBox>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <Label htmlFor="rbac-reset-password">
                    Đặt lại mật khẩu mới
                  </Label>
                  <Input
                    id="rbac-reset-password"
                    type="password"
                    className="sm:max-w-sm"
                    placeholder="Nhập mật khẩu mới (tối thiểu 8 ký tự) nếu muốn đổi..."
                    value={resetPassword}
                    onChange={(e) => onResetPasswordChange(e.target.value)}
                  />
                </div>
              </SurfaceBox>
            ) : null}

            <MutedText>
              Thay đổi sẽ áp dụng cho toàn bộ tài khoản thuộc vai trò{" "}
              {getRoleLabel(draftRole)}.
            </MutedText>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {PERMISSION_LIST.filter(
                (perm) => perm.bit !== PERMISSIONS.USER_READ,
              ).map((perm) => {
                const isLockedAdminPerm =
                  draftRole === "ADMIN" && perm.bit === PERMISSIONS.USER_WRITE;
                const isSelfAdminWriteLock =
                  isSelf && draftRole === "ADMIN" && perm.bit === PERMISSIONS.USER_WRITE;
                return (
                  <SurfaceBox key={perm.code}>
                    <InlineRow justify="between">
                      <Stack gap="xs">
                        <strong>{perm.label}</strong>
                        <MutedText>{perm.description}</MutedText>
                        {(isLockedAdminPerm || isSelfAdminWriteLock) && (
                          <span className="text-xs text-amber-600 dark:text-amber-400">
                            (Không thể tự gỡ quyền này)
                          </span>
                        )}
                      </Stack>
                      <Switch
                        disabled={!canEdit || isLockedAdminPerm || isSelfAdminWriteLock}
                        checked={hasBitPermission(draftMask, perm.bit)}
                        onCheckedChange={() => onToggleBit(perm.bit)}
                      />
                    </InlineRow>
                  </SurfaceBox>
                );
              })}
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
