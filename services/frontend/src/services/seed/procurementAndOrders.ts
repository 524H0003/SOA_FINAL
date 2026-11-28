import type {
  OrderRecord,
  PurchaseOrder,
  StocktakeRecord,
  Supplier,
} from "@/src/types/restaurant";

/** Builds signed suppliers for procurement and warehouse goods receipts. */
export function buildSuppliers(): readonly Supplier[] {
  return [
    {
      id: "SUP-01",
      name: "Công ty Thực phẩm Cao cấp Việt Mỹ",
      phone: "028-3811-8899",
      category: "Thịt bò nhập khẩu & Viên thả lẩu",
      contractCode: "HD-VM-2026",
      isActive: true,
    },
    {
      id: "SUP-02",
      name: "Hải sản Tươi sống Phan Thiết",
      phone: "0252-3822-456",
      category: "Hải sản tươi sống",
      contractCode: "HD-PT-2026",
      isActive: true,
    },
    {
      id: "SUP-03",
      name: "Nông sản Đà Lạt GAP",
      phone: "0263-3555-789",
      category: "Rau củ & Nấm lẩu",
      contractCode: "HD-DL-2026",
      isActive: true,
    },
    {
      id: "SUP-04",
      name: "Gia vị & Cốt lẩu Á Đông",
      phone: "028-3944-6677",
      category: "Cốt lẩu, Mì & Đồ khô",
      contractCode: "HD-AD-2026",
      isActive: true,
    },
  ];
}

/** Builds sample purchase orders: one pending delivery and one posted receipt. */
export function buildPurchaseOrders(
  todayDate: string,
  yesterdayDate: string,
  pastDayIso: string,
): readonly PurchaseOrder[] {
  return [
    {
      id: "PO-2026-001",
      branchId: "CN-Q1",
      supplierId: "SUP-02",
      supplierName: "Hải sản Tươi sống Phan Thiết",
      orderDate: todayDate,
      expectedDate: todayDate,
      receivedAt: null,
      status: "PENDING",
      note: "Bổ sung gấp hải sản tươi vì Tôm sú chạm ngưỡng cảnh báo.",
      lines: [
        {
          ingredientId: "ING-SHRIMP",
          ingredientName: "Tôm sú tươi sống",
          unit: "KG",
          orderedQty: 5,
          receivedQty: 0,
          unitCost: 320000,
        },
        {
          ingredientId: "ING-SQUID",
          ingredientName: "Mực trứng Phan Thiết",
          unit: "KG",
          orderedQty: 4,
          receivedQty: 0,
          unitCost: 245000,
        },
      ],
    },
    {
      id: "PO-2026-002",
      branchId: "CN-Q1",
      supplierId: "SUP-01",
      supplierName: "Công ty Thực phẩm Cao cấp Việt Mỹ",
      orderDate: yesterdayDate,
      expectedDate: yesterdayDate,
      receivedAt: pastDayIso,
      status: "RECEIVED",
      note: "Nhập lô thịt bò ca sáng hôm qua.",
      lines: [
        {
          ingredientId: "ING-BEEF",
          ingredientName: "Ba chỉ bò Mỹ thái lát",
          unit: "KG",
          orderedQty: 10,
          receivedQty: 10,
          unitCost: 215000,
        },
        {
          ingredientId: "ING-SHANK",
          ingredientName: "Bắp bò hoa Úc",
          unit: "KG",
          orderedQty: 6,
          receivedQty: 5.8,
          unitCost: 280000,
        },
      ],
    },
  ];
}

/** Builds initial persisted end-of-day stocktake report history. */
export function buildStocktakeHistory(
  pastDayIso: string,
): readonly StocktakeRecord[] {
  return [
    {
      id: "KK-2026-001",
      branchId: "CN-Q1",
      closedAt: pastDayIso,
      closedBy: "Lê Hoàng Nam (Quản lý)",
      totalItems: 12,
      discrepancyCount: 1,
      summary: "Lệch 1 mặt hàng: Ba chỉ bò Mỹ thái lát (-0.2 KG).",
    },
  ];
}

/** Builds initial orders showing all workflow stages. */
export function buildOrders(
  nowIso: string,
  pastTenMinIso: string,
  pastHalfHourIso: string,
): readonly OrderRecord[] {
  return [
    {
      id: "ORD-1001",
      branchId: "CN-Q1",
      tableId: "TBL-Q1-02",
      tableNumber: "B02",
      sessionId: "SS-102",
      roundNumber: 1,
      lines: [
        {
          menuItemId: "MENU-01",
          name: "Lẩu Thái Tomyum Chua Cay",
          station: "HOT_POT",
          modifierName: "Cay vừa",
          quantityFactor: 1,
          unitPrice: 189000,
          quantity: 1,
          note: "",
        },
        {
          menuItemId: "MENU-04",
          name: "Ba Chỉ Bò Mỹ Cuộn",
          station: "COLD_PREP",
          modifierName: "Tiêu chuẩn (200g)",
          quantityFactor: 1,
          unitPrice: 119000,
          quantity: 2,
          note: "Ra sớm cùng nước lẩu",
        },
      ],
      subtotal: 427000,
      voucherCode: null,
      discountAmount: 0,
      finalTotal: 427000,
      status: "PREPARING",
      paymentStatus: "UNPAID",
      ingredientsPicked: true,
      createdAt: pastTenMinIso,
      receiptId: null,
    },
    {
      id: "ORD-1002",
      branchId: "CN-Q1",
      tableId: "TBL-Q1-04",
      tableNumber: "B04",
      sessionId: "SS-104",
      roundNumber: 1,
      lines: [
        {
          menuItemId: "MENU-03",
          name: "Lẩu Nấm Dưỡng Sinh",
          station: "HOT_POT",
          modifierName: "Thanh đạm",
          quantityFactor: 1,
          unitPrice: 179000,
          quantity: 1,
          note: "",
        },
        {
          menuItemId: "MENU-09",
          name: "Mẹt Rau & Nấm Tổng Hợp",
          station: "COLD_PREP",
          modifierName: "Phần vừa",
          quantityFactor: 1,
          unitPrice: 69000,
          quantity: 1,
          note: "",
        },
        {
          menuItemId: "MENU-10",
          name: "Trà Đào Cam Sả Đá Tuyết",
          station: "BAR",
          modifierName: "Ít đường ít đá",
          quantityFactor: 1,
          unitPrice: 39000,
          quantity: 2,
          note: "",
        },
      ],
      subtotal: 326000,
      voucherCode: null,
      discountAmount: 0,
      finalTotal: 326000,
      status: "PENDING_KITCHEN",
      paymentStatus: "UNPAID",
      ingredientsPicked: false,
      createdAt: nowIso,
      receiptId: null,
    },
    {
      id: "ORD-1000",
      branchId: "CN-Q1",
      tableId: "TBL-Q1-01",
      tableNumber: "B01",
      sessionId: "SS-100",
      roundNumber: 1,
      lines: [
        {
          menuItemId: "MENU-02",
          name: "Lẩu Tứ Xuyên Tê Cay",
          station: "HOT_POT",
          modifierName: "Chuẩn vị",
          quantityFactor: 1,
          unitPrice: 199000,
          quantity: 1,
          note: "",
        },
        {
          menuItemId: "MENU-05",
          name: "Bắp Bò Hoa Úc",
          station: "COLD_PREP",
          modifierName: "Đĩa lớn (300g)",
          quantityFactor: 1.5,
          unitPrice: 204000,
          quantity: 1,
          note: "",
        },
      ],
      subtotal: 403000,
      voucherCode: null,
      discountAmount: 0,
      finalTotal: 403000,
      status: "COMPLETED",
      paymentStatus: "PAID_CASH",
      ingredientsPicked: true,
      createdAt: pastHalfHourIso,
      receiptId: "RCP-1000",
    },
  ];
}
