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

/** Maps canonical backend role names to frontend UserRole identifiers. */
export function backendRoleToFrontend(
  roleName: string | null | undefined,
): UserRole {
  switch ((roleName ?? "").trim().toUpperCase()) {
    case "WAITER_CASHIER":
    case "CASHIER":
      return "CASHIER";
    case "KITCHEN_KDS":
    case "KITCHEN":
      return "KITCHEN";
    case "MANAGER":
      return "MANAGER";
    case "MARKETING":
      return "MARKETING";
    case "SUPER_ADMIN":
    case "IT_ADMIN":
    case "ADMIN":
      return "ADMIN";
    default:
      return "CUSTOMER";
  }
}

/** Maps frontend UserRole identifiers to canonical backend role names. */
export function frontendRoleToBackend(role: UserRole): string {
  switch (role) {
    case "CASHIER":
      return "WAITER_CASHIER";
    case "KITCHEN":
      return "KITCHEN_KDS";
    case "ADMIN":
      return "IT_ADMIN";
    case "MANAGER":
      return "MANAGER";
    case "MARKETING":
      return "MARKETING";
    case "CUSTOMER":
      return "CUSTOMER";
  }
}

/** Returns natural Vietnamese label for a user role. */
export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "CUSTOMER":
      return "Khách hàng";
    case "CASHIER":
      return "Nhân viên phục vụ";
    case "KITCHEN":
      return "Nhân viên bếp";
    case "MANAGER":
      return "Quản lý";
    case "MARKETING":
      return "Marketing";
    case "ADMIN":
      return "Quản trị Hệ thống";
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
    case "AWAITING_CONFIRMATION":
      return "Chờ xác nhận thanh toán";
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

/** Metadata list of all 12 active 16-bit RBAC flags aligned with backend. */
export const PERMISSION_LIST: readonly PermissionMeta[] = [
  {
    bit: PERMISSIONS.USER_READ,
    code: "USER_READ",
    label: "Hồ sơ cá nhân",
    description: "Xem thông tin tài khoản và ca trực đang đăng nhập",
  },
  {
    bit: PERMISSIONS.USER_WRITE,
    code: "USER_WRITE",
    label: "Quản trị nhân sự & Phân quyền",
    description: "Tạo, khóa/mở tài khoản nhân viên và cấp quyền 16-bit RBAC",
  },
  {
    bit: PERMISSIONS.MENU_MANAGE,
    code: "MENU_MANAGE",
    label: "Chi nhánh & Thực đơn",
    description: "Quản lý chi nhánh, món ăn và bật/tắt trạng thái phục vụ",
  },
  {
    bit: PERMISSIONS.ORDER_CREATE,
    code: "ORDER_CREATE",
    label: "Mở bàn & Đặt món",
    description: "Mở/đóng phiên bàn, tạo đơn tại quầy và tiếp nhận gọi món",
  },
  {
    bit: PERMISSIONS.ORDER_PROCESS,
    code: "ORDER_PROCESS",
    label: "Màn hình Bếp KDS & In tem",
    description: "Nhận và trả món tại Bếp, xem công thức và in tem hạn dùng",
  },
  {
    bit: PERMISSIONS.INVENTORY_MAN,
    code: "INVENTORY_MAN",
    label: "Quản lý Kho, BOM & Kiểm kê",
    description: "Nhập kho, thiết lập định mức BOM, ghi nhận hủy và kiểm kê",
  },
  {
    bit: PERMISSIONS.PAYMENT_MAN,
    code: "PAYMENT_MAN",
    label: "Thu ngân, Quyết toán & Tiền Tip",
    description: "Xác nhận tiền mặt, thanh toán gộp phiên bàn và đối soát",
  },
  {
    bit: PERMISSIONS.PROMO_MANAGE,
    code: "PROMO_MANAGE",
    label: "Khuyến mãi & Chiến dịch",
    description: "Tạo mã giảm giá, chương trình ưu đãi và kết thúc chiến dịch",
  },
  {
    bit: PERMISSIONS.INVENTORY_PRICE_WRITE,
    code: "INVENTORY_PRICE_WRITE",
    label: "Cập nhật giá vốn nguyên liệu",
    description: "Điều chỉnh đơn giá nhập nguyên liệu tính Ma trận giá vốn BOM",
  },
  {
    bit: PERMISSIONS.SHELF_LIFE_CONFIG,
    code: "SHELF_LIFE_CONFIG",
    label: "Cấu hình Hạn sử dụng & Mẫu tem",
    description: "Thiết lập giờ dùng sau khui, mẫu sơ chế BTP và bố cục tem in",
  },
  {
    bit: PERMISSIONS.REPORT_VIEW,
    code: "REPORT_VIEW",
    label: "Báo cáo Ma trận Giá vốn & Đánh giá",
    description: "Xem doanh thu thuần, % giá vốn BOM, Quỹ Tip và phản hồi khách",
  },
  {
    bit: PERMISSIONS.SUPPLIER_MANAGE,
    code: "SUPPLIER_MANAGE",
    label: "Nhà cung cấp & Đơn nhập hàng (PO)",
    description: "Quản lý hợp đồng nhà cung cấp, tạo PO và kiểm đếm nhập hàng",
  },
];
