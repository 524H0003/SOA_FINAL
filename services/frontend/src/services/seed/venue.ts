import type {
  Branch,
  CustomerReview,
  DiningTable,
  TableSession,
} from "@/src/types/restaurant";

/** Builds default restaurant branches for demo state. */
export function buildBranches(): readonly Branch[] {
  return [
    {
      id: "CN-Q1",
      name: "Lẩu À la carte — Quận 1",
      address: "120 Nguyễn Huệ, P. Bến Nghé, Q.1, TP.HCM",
      phone: "028-3822-1001",
      isActive: true,
    },
    {
      id: "CN-Q7",
      name: "Lẩu À la carte — Quận 7",
      address: "19 Nguyễn Hữu Thọ, P. Tân Phong, Q.7, TP.HCM",
      phone: "028-3775-2002",
      isActive: true,
    },
  ];
}

/** Builds default active sessions matching occupied seed tables. */
export function buildSessions(
  nowIso: string,
  pastTenMinIso: string,
): readonly TableSession[] {
  return [
    {
      id: "SS-102",
      qrToken: "hp_q1_b02_9f4a2c",
      branchId: "CN-Q1",
      tableId: "TBL-Q1-02",
      openedAt: pastTenMinIso,
      roundCount: 1,
    },
    {
      id: "SS-104",
      qrToken: "hp_q1_b04_7c2e1b",
      branchId: "CN-Q1",
      tableId: "TBL-Q1-04",
      openedAt: nowIso,
      roundCount: 1,
    },
    {
      id: "SS-202",
      qrToken: "hp_q7_b02_5a8d3e",
      branchId: "CN-Q7",
      tableId: "TBL-Q7-02",
      openedAt: nowIso,
      roundCount: 0,
    },
  ];
}

/** Builds floor dining tables across branches. */
export function buildTables(): readonly DiningTable[] {
  return [
    {
      id: "TBL-Q1-01",
      branchId: "CN-Q1",
      tableNumber: "B01",
      areaName: "Tầng 1",
      capacity: 4,
      status: "AVAILABLE",
      activeSessionId: null,
    },
    {
      id: "TBL-Q1-02",
      branchId: "CN-Q1",
      tableNumber: "B02",
      areaName: "Tầng 1",
      capacity: 4,
      status: "OCCUPIED",
      activeSessionId: "SS-102",
    },
    {
      id: "TBL-Q1-03",
      branchId: "CN-Q1",
      tableNumber: "B03",
      areaName: "Tầng 1",
      capacity: 6,
      status: "RESERVED",
      activeSessionId: null,
    },
    {
      id: "TBL-Q1-04",
      branchId: "CN-Q1",
      tableNumber: "B04",
      areaName: "Tầng 2",
      capacity: 4,
      status: "OCCUPIED",
      activeSessionId: "SS-104",
    },
    {
      id: "TBL-Q1-05",
      branchId: "CN-Q1",
      tableNumber: "B05",
      areaName: "Tầng 2",
      capacity: 6,
      status: "AVAILABLE",
      activeSessionId: null,
    },
    {
      id: "TBL-Q1-06",
      branchId: "CN-Q1",
      tableNumber: "B06",
      areaName: "Phòng VIP",
      capacity: 8,
      status: "AVAILABLE",
      activeSessionId: null,
    },
    {
      id: "TBL-Q7-01",
      branchId: "CN-Q7",
      tableNumber: "B01",
      areaName: "Sảnh chính",
      capacity: 4,
      status: "AVAILABLE",
      activeSessionId: null,
    },
    {
      id: "TBL-Q7-02",
      branchId: "CN-Q7",
      tableNumber: "B02",
      areaName: "Sảnh chính",
      capacity: 6,
      status: "OCCUPIED",
      activeSessionId: "SS-202",
    },
  ];
}

/** Builds initial customer reviews for the Reports Feedback tab. */
export function buildReviews(now: number): readonly CustomerReview[] {
  const hourMs = 3600000;
  return [
    {
      id: "REV-101",
      branchId: "CN-Q1",
      tableNumber: "B01",
      rating: 5,
      topic: "Món ăn",
      comment: "Nước lẩu Thái Tomyum đậm vị, thịt bò Mỹ tươi và lên món nhanh.",
      createdAt: new Date(now - 0.5 * hourMs).toISOString(),
    },
    {
      id: "REV-102",
      branchId: "CN-Q1",
      tableNumber: "B05",
      rating: 5,
      topic: "Phục vụ",
      comment: "Nhân viên phục vụ nhiệt tình, châm nước lẩu liên tục.",
      createdAt: new Date(now - 1 * hourMs).toISOString(),
    },
    {
      id: "REV-103",
      branchId: "CN-Q1",
      tableNumber: "B03",
      rating: 4,
      topic: "Không gian",
      comment: "Đồ ăn ngon, quầy nước chấm đa dạng. Mong cuối tuần thêm bàn.",
      createdAt: new Date(now - 2 * hourMs).toISOString(),
    },
    {
      id: "REV-104",
      branchId: "CN-Q1",
      tableNumber: "B06",
      rating: 3,
      topic: "Tốc độ bếp",
      comment: "Giờ cao điểm món hải sản ra hơi chậm khoảng 18 phút.",
      createdAt: new Date(now - 4 * hourMs).toISOString(),
    },
    {
      id: "REV-105",
      branchId: "CN-Q1",
      tableNumber: "B02",
      rating: 5,
      topic: "Trải nghiệm QR",
      comment: "Trà đào cam sả rất thơm, gọi món qua QR tại bàn tiện lợi.",
      createdAt: new Date(now - 5 * hourMs).toISOString(),
    },
    {
      id: "REV-106",
      branchId: "CN-Q1",
      tableNumber: "B04",
      rating: 5,
      topic: "Món ăn",
      comment: "Lẩu nấm dưỡng sinh thanh ngọt, rau nấm tươi sạch.",
      createdAt: new Date(now - 6 * hourMs).toISOString(),
    },
  ];
}
