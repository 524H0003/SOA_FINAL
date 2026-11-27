import type {
  KitchenStation,
  OrderStatus,
  PaymentStatus,
  PermissionMeta,
  TableStatus,
  UserRole,
} from "@/src/types/restaurant";
import { PERMISSIONS } from "@/src/types/restaurant";

/** Formats an integer VND amount into clean Vietnamese currency display. */
export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")} đ`;
}

/** Formats an ISO timestamp into HH:mm Vietnamese local time. */
export function formatTimeShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Computes elapsed minutes since the given ISO timestamp. */
export function getElapsedMinutes(isoString: string): number {
  const start = new Date(isoString).getTime();
  if (Number.isNaN(start)) {
    return 0;
  }
  const diff = Math.floor((Date.now() - start) / 60000);
  return diff < 0 ? 0 : diff;
}

/** Returns natural Vietnamese label for a user role. */
export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "CUSTOMER":
      return "Khách hàng";
    case "CASHIER":
      return "Nhân viên phục vụ";
    case "KITCHEN":
      return "Bếp (Đơn hàng)";
    case "MANAGER":
      return "Quản lý";
    case "MARKETING":
      return "Marketing";
    case "ADMIN":
      return "Quản trị HTTT";
  }
}

/** Returns natural Vietnamese label for a table status. */
export function getTableStatusLabel(status: TableStatus): string {
  switch (status) {
    case "AVAILABLE":
      return "Trống";
    case "OCCUPIED":
      return "Đang phục vụ";
    case "RESERVED":
      return "Đã đặt trước";
    case "OUT_OF_SERVICE":
      return "Ngưng phục vụ";
  }
}

/** Returns natural Vietnamese label for an order workflow status. */
export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case "PENDING_KITCHEN":
      return "Chờ bếp nhận";
    case "PREPARING":
      return "Đang chuẩn bị";
    case "SERVED":
      return "Đã xuất món";
    case "COMPLETED":
      return "Hoàn tất";
    case "CANCELLED":
      return "Đã hủy";
  }
}

/** Returns natural Vietnamese label for payment state. */
export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "UNPAID":
      return "Chưa thanh toán";
    case "PAID_ONLINE":
      return "Đã thanh toán Online";
    case "PAID_CASH":
      return "Đã thu tiền mặt";
  }
}

/** Returns natural Vietnamese label for a kitchen preparation station. */
export function getStationLabel(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng (Nước lẩu)";
    case "COLD_PREP":
      return "Bếp Lạnh (Thịt & Hải sản)";
    case "BAR":
      return "Quầy Bar & Đồ uống";
  }
}

/** Checks whether a bitmask includes the required permission bit. */
export function hasBitPermission(
  userBitmask: number,
  requiredBit: number,
): boolean {
  if (requiredBit === 0) {
    return true;
  }
  return (userBitmask & requiredBit) === requiredBit;
}

/** Metadata list of all 8 RBAC bits aligned with backend specification. */
export const PERMISSION_LIST: readonly PermissionMeta[] = [
  {
    bit: PERMISSIONS.USER_READ,
    code: "USER_READ",
    label: "Xem người dùng",
    description: "Xem thông tin hồ sơ và danh sách tài khoản",
  },
  {
    bit: PERMISSIONS.USER_WRITE,
    code: "USER_WRITE",
    label: "Quản trị tài khoản & Quyền",
    description: "Tạo, khóa tài khoản và phân quyền hệ thống",
  },
  {
    bit: PERMISSIONS.MENU_MANAGE,
    code: "MENU_MANAGE",
    label: "Quản lý chi nhánh & Thực đơn",
    description: "Cấu hình chi nhánh, món lẩu và trạng thái bán",
  },
  {
    bit: PERMISSIONS.ORDER_CREATE,
    code: "ORDER_CREATE",
    label: "Tạo đơn gọi món",
    description: "Khách đặt tại bàn hoặc nhân viên phục vụ tạo đơn POS",
  },
  {
    bit: PERMISSIONS.ORDER_PROCESS,
    code: "ORDER_PROCESS",
    label: "Xử lý đơn bếp & Bàn",
    description: "Điều phối đơn bếp, mở và đóng phiên phục vụ bàn",
  },
  {
    bit: PERMISSIONS.INVENTORY_MAN,
    code: "INVENTORY_MAN",
    label: "Quản lý kho & Định mức BOM",
    description: "Nhập kho, thiết lập BOM và chốt kiểm kê cuối ngày",
  },
  {
    bit: PERMISSIONS.PAYMENT_MAN,
    code: "PAYMENT_MAN",
    label: "Thu tiền & Hóa đơn",
    description: "Xác nhận thanh toán tiền mặt, trực tuyến và in biên nhận",
  },
  {
    bit: PERMISSIONS.PROMO_MANAGE,
    code: "PROMO_MANAGE",
    label: "Quản lý khuyến mãi",
    description: "Tạo chiến dịch, mã giảm giá và xem báo cáo lượt dùng",
  },
];
