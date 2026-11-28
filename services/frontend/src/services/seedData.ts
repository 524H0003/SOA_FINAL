import type { RestaurantState } from "@/src/types/restaurant";
import {
  attachShelfLifeDefaults,
  buildIngredients,
  buildInitialShelfLifeLabels,
  buildPrepTemplates,
  buildWarehouses,
} from "./seed/ingredients";
import { buildMenuItems } from "./seed/menu";
import {
  buildOrders,
  buildPurchaseOrders,
  buildStocktakeHistory,
  buildSuppliers,
} from "./seed/procurementAndOrders";
import { buildUsers, buildVouchers } from "./seed/usersAndPromos";
import {
  buildBranches,
  buildReviews,
  buildSessions,
  buildTables,
} from "./seed/venue";
/** Creates a fresh seed RestaurantState anchored at current time. */
export function createSeedState(): RestaurantState {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const pastTenMinIso = new Date(now - 10 * 60000).toISOString();
  const pastHalfHourIso = new Date(now - 35 * 60000).toISOString();
  const pastDayMs = now - 24 * 60 * 60000;
  const pastDayIso = new Date(pastDayMs).toISOString();
  const todayDate = nowIso.slice(0, 10);
  const yesterdayDate = pastDayIso.slice(0, 10);

  return {
    branches: buildBranches(),
    activeBranchId: "CN-Q1",
    tables: buildTables(),
    sessions: buildSessions(nowIso, pastTenMinIso),
    menuItems: buildMenuItems(),
    warehouses: buildWarehouses(),
    ingredients: attachShelfLifeDefaults(buildIngredients()),
    prepTemplates: buildPrepTemplates(),
    shelfLifeLabels: buildInitialShelfLifeLabels(now),
    suppliers: buildSuppliers(),
    purchaseOrders: buildPurchaseOrders(todayDate, yesterdayDate, pastDayIso),
    stocktakeHistory: buildStocktakeHistory(pastDayIso),
    orders: buildOrders(nowIso, pastTenMinIso, pastHalfHourIso),
    vouchers: buildVouchers(),
    users: buildUsers(),
    serviceCalls: [
      {
        id: "CALL-101",
        branchId: "CN-Q1",
        tableNumber: "B02",
        requestType: "Châm thêm nước lẩu Thái",
        createdAt: pastTenMinIso,
        resolved: false,
      },
    ],
    reviews: buildReviews(now),
    activities: [
      {
        id: "ACT-003",
        source: "Khách hàng",
        message:
          "Bàn B04 đặt đợt 1 gồm Lẩu Nấm, Rau Nấm, 2 Trà Đào (326.000 đ).",
        createdAt: nowIso,
      },
      {
        id: "ACT-002",
        source: "Bếp",
        message:
          "Bếp trưởng đã nhận đơn #ORD-1001 (Bàn B02) và xuất nguyên liệu.",
        createdAt: pastTenMinIso,
      },
      {
        id: "ACT-001",
        source: "Phục vụ",
        message: "Đã thu tiền mặt 403.000 đ và đóng phiên bàn B01.",
        createdAt: pastHalfHourIso,
      },
    ],
    orderSequence: 1003,
    portalConfig: {
      slides: [
        {
          title: "Đại tiệc Nhúng Lẩu Thượng Hạng",
          subtitle:
            "Thưởng thức 5 vị nước lẩu truyền thống, thịt bò Wagyu mềm tan " +
            "và hải sản tươi sống mỗi ngày. Gọi món tại bàn tức thì qua mã QR.",
          badgeText: "Ưu đãi độc quyền hôm nay",
          imageUrl:
            "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
            "auto=format&fit=crop&w=1600&q=80",
        },
        {
          title: "Khung Giờ Vàng · Tặng Set Rau Nấm Tươi",
          subtitle:
            "Thưởng thức set rau nhúng và nấm tươi không giới hạn cho mọi bàn " +
            "đặt trước hoặc dùng bữa trong khung giờ 11h - 14h hàng ngày.",
          badgeText: "Sự kiện nổi bật trong tuần",
          imageUrl:
            "https://images.unsplash.com/photo-1569058242252-623df46b5025?" +
            "auto=format&fit=crop&w=1600&q=80",
        },
        {
          title: "Đặc Quyền Hội Viên · Giảm Ngay 50.000 đ",
          subtitle:
            "Áp dụng trực tiếp mã ưu đãi GIAM50K cho hóa đơn từ 400.000 đ. " +
            "Tích lũy điểm thưởng và nhận quà sinh nhật đặc sắc tại bàn.",
          badgeText: "Chương trình tri ân thành viên",
          imageUrl:
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836?" +
            "auto=format&fit=crop&w=1600&q=80",
        },
      ],
      events: [
        {
          id: "EVT-ACOUSTIC",
          title: "Đêm nhạc Acoustic & Múa mì trực tiếp",
          scheduleText: "Thứ 6 – Chủ Nhật · 19:00 – 21:30",
          locationText: "Áp dụng toàn hệ thống",
          description:
            "Thưởng thức giai điệu Acoustic ấm cúng kết hợp màn biểu diễn " +
            "múa mì thủ công ngay tại bàn tiệc lẩu cuối tuần.",
          perkText: "Tặng 1 phần Mì Trứng Tươi múa tay cho bàn từ 4 khách",
          imageUrl:
            "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
            "auto=format&fit=crop&w=900&q=80",
        },
        {
          id: "EVT-BIRTHDAY",
          title: "Ưu đãi Sinh nhật — Tặng Nồi Lẩu 2 Ngăn",
          scheduleText: "Trong tuần lễ sinh nhật",
          locationText: "Khách dùng bữa tại nhà hàng",
          description:
            "Kỷ niệm ngày đặc biệt bên gia đình và bạn bè với không gian bàn " +
            "tiệc trang trí tinh tế cùng nghi thức chúc mừng ấm áp.",
          perkText: "Miễn phí 1 Nồi Lẩu trị giá 199.000 đ & gói trang trí bàn",
          imageUrl:
            "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?" +
            "auto=format&fit=crop&w=900&q=80",
        },
        {
          id: "EVT-HAPPYHOUR",
          title: "Happy Hour Trưa — Buffet Rau Nấm 0đ",
          scheduleText: "Thứ 2 – Thứ 6 · 11:00 – 14:00",
          locationText: "Khung giờ vàng bữa trưa",
          description:
            "Bữa trưa thanh nhẹ, giàu dinh dưỡng với quầy rau cải thảo, nấm " +
            "kim châm và nấm đùi gà tươi nhập mới mỗi sáng.",
          perkText: "Tặng Mẹt Rau & Nấm không giới hạn khi gọi từ 2 đĩa thịt",
          imageUrl:
            "https://images.unsplash.com/photo-1540420773420-3366772f4999?" +
            "auto=format&fit=crop&w=900&q=80",
        },
      ],
      announcementActive: true,
      announcementText:
        "Ưu đãi tại bàn: Nhập mã LAU10 giảm 10% tổng hóa đơn khi thanh toán.",
    },
  };
}
