import { Button } from "@/components/ui/button";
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
  CenteredFormDialog,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { type UserRole } from "@/src/types/restaurant";
import { getRoleLabel } from "@/src/utils/formatters";

/** Props for CreateUserDialog. */
export interface CreateUserDialogProps {
  /** Whether dialog is open. */
  readonly open: boolean;
  /** Open state change handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Draft full name. */
  readonly newName: string;
  /** Updates draft full name. */
  readonly onNameChange: (val: string) => void;
  /** Draft email. */
  readonly newEmail: string;
  /** Updates draft email. */
  readonly onEmailChange: (val: string) => void;
  /** Draft phone number. */
  readonly newPhone: string;
  /** Updates draft phone number. */
  readonly onPhoneChange: (val: string) => void;
  /** Draft initial password. */
  readonly newPassword: string;
  /** Updates draft initial password. */
  readonly onPasswordChange: (val: string) => void;
  /** Draft initial role. */
  readonly newRole: UserRole;
  /** Updates draft initial role. */
  readonly onRoleChange: (val: string | null) => void;
  /** Inline validation errors by field key. */
  readonly errors: Map<string, string>;
  /** Clears a single field error key. */
  readonly onClearError: (key: string) => void;
  /** Submits create user action. */
  readonly onSubmit: () => void;
}

/** Modal dialog for HTTT to create a new staff account with initial password. */
export function CreateUserDialog({
  open,
  onOpenChange,
  newName,
  onNameChange,
  newEmail,
  onEmailChange,
  newPhone,
  onPhoneChange,
  newPassword,
  onPasswordChange,
  newRole,
  onRoleChange,
  errors,
  onClearError,
  onSubmit,
}: CreateUserDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tạo tài khoản nhân viên"
      footer={<Button onClick={onSubmit}>Tạo tài khoản</Button>}
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Label htmlFor="u-name">Họ và tên</Label>
          <Input
            id="u-name"
            aria-invalid={Boolean(errors.get("name"))}
            placeholder="Nhập họ và tên..."
            value={newName}
            onChange={(e) => {
              onNameChange(e.target.value);
              onClearError("name");
            }}
          />
          <FormFieldError message={errors.get("name")} />
        </Stack>
        <FormTwoColGrid>
          <Stack gap="xs">
            <Label htmlFor="u-email">Tên đăng nhập</Label>
            <Input
              id="u-email"
              type="text"
              aria-invalid={Boolean(errors.get("email"))}
              placeholder="Ví dụ: bep01 hoặc nhanvien@hotpot.vn"
              value={newEmail}
              onChange={(e) => {
                onEmailChange(e.target.value);
                onClearError("email");
              }}
            />
            <FormFieldError message={errors.get("email")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="u-phone">Số điện thoại</Label>
            <Input
              id="u-phone"
              aria-invalid={Boolean(errors.get("phone"))}
              placeholder="Nhập số điện thoại..."
              value={newPhone}
              onChange={(e) => {
                onPhoneChange(e.target.value);
                onClearError("phone");
              }}
            />
            <FormFieldError message={errors.get("phone")} />
          </Stack>
        </FormTwoColGrid>
        <Stack gap="xs">
          <Label htmlFor="u-pass">Mật khẩu khởi tạo</Label>
          <Input
            id="u-pass"
            type="password"
            aria-invalid={Boolean(errors.get("password"))}
            placeholder="Nhập mật khẩu ban đầu (tối thiểu 6 ký tự)..."
            value={newPassword}
            onChange={(e) => {
              onPasswordChange(e.target.value);
              onClearError("password");
            }}
          />
          <FormFieldError message={errors.get("password")} />
        </Stack>
        <Stack gap="xs">
          <Label>Vai trò khởi tạo</Label>
          <FullWidthSelectBox>
            <Select value={newRole} onValueChange={onRoleChange}>
              <SelectTrigger>
                <SelectValue>{getRoleLabel(newRole)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASHIER">Nhân viên phục vụ</SelectItem>
                <SelectItem value="KITCHEN">Bếp (Đơn hàng)</SelectItem>
                <SelectItem value="MANAGER">Quản lý</SelectItem>
                <SelectItem value="MARKETING">Marketing</SelectItem>
                <SelectItem value="ADMIN">Quản trị Hệ thống</SelectItem>
              </SelectContent>
            </Select>
          </FullWidthSelectBox>
        </Stack>
      </Stack>
    </CenteredFormDialog>
  );
}
