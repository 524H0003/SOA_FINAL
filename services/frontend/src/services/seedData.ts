import type {
  Branch,
  CustomerReview,
  DiningTable,
  Ingredient,
  MenuItem,
  OrderRecord,
  PrepTemplate,
  PurchaseOrder,
  RestaurantState,
  ShelfLifeLabel,
  StocktakeRecord,
  Supplier,
  TableSession,
  UserAccount,
  Voucher,
  Warehouse,
} from "@/src/types/restaurant";

/** Builds default restaurant branches for demo state. */
function buildBranches(): readonly Branch[] {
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
function buildSessions(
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
function buildTables(): readonly DiningTable[] {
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

/** Builds warehouses for branches. */
function buildWarehouses(): readonly Warehouse[] {
  return [
    {
      id: "WH-Q1-COLD",
      branchId: "CN-Q1",
      name: "Kho Lạnh Quận 1",
      storageType: "Bảo quản tươi sống (-18°C / 4°C)",
    },
    {
      id: "WH-Q1-DRY",
      branchId: "CN-Q1",
      name: "Kho Khô & Gia Vị Q1",
      storageType: "Nhiệt độ phòng",
    },
    {
      id: "WH-Q7-COLD",
      branchId: "CN-Q7",
      name: "Kho Tổng Quận 7",
      storageType: "Kho tổng hợp",
    },
  ];
}

/** Builds seed inventory ingredients with realistic physical and held values. */
function buildIngredients(): readonly Ingredient[] {
  return [
    {
      id: "ING-TOMYUM",
      warehouseId: "WH-Q1-DRY",
      name: "Cốt lẩu Thái Tomyum",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 20,
      hold: 0.5,
      consumedToday: 2,
      minThreshold: 5,
    },
    {
      id: "ING-SICHUAN",
      warehouseId: "WH-Q1-DRY",
      name: "Cốt lẩu Tứ Xuyên tê cay",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 15,
      hold: 0,
      consumedToday: 1.5,
      minThreshold: 4,
    },
    {
      id: "ING-MUSHROOM",
      warehouseId: "WH-Q1-DRY",
      name: "Nước hầm nấm dưỡng sinh",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 18,
      hold: 0.5,
      consumedToday: 1,
      minThreshold: 4,
    },
    {
      id: "ING-BEEF",
      warehouseId: "WH-Q1-COLD",
      name: "Ba chỉ bò Mỹ thái lát",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 14,
      hold: 0.4,
      consumedToday: 3.2,
      minThreshold: 3,
    },
    {
      id: "ING-SHANK",
      warehouseId: "WH-Q1-COLD",
      name: "Bắp bò hoa Úc",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 10,
      hold: 0,
      consumedToday: 1.8,
      minThreshold: 2.5,
    },
    {
      id: "ING-SHRIMP",
      warehouseId: "WH-Q1-COLD",
      name: "Tôm sú tươi sống",
      category: "Hải sản tươi sống",
      unit: "KG",
      physical: 2.1,
      hold: 0.3,
      consumedToday: 1.2,
      minThreshold: 2,
    },
    {
      id: "ING-SQUID",
      warehouseId: "WH-Q1-COLD",
      name: "Mực trứng Phan Thiết",
      category: "Hải sản tươi sống",
      unit: "KG",
      physical: 6,
      hold: 0,
      consumedToday: 0.9,
      minThreshold: 1.5,
    },
    {
      id: "ING-BALLS",
      warehouseId: "WH-Q1-COLD",
      name: "Đậu hũ phô mai & Bò viên",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 12,
      hold: 0,
      consumedToday: 2,
      minThreshold: 2.5,
    },
    {
      id: "ING-VEGGIE",
      warehouseId: "WH-Q1-COLD",
      name: "Rau & Nấm lẩu tổng hợp",
      category: "Rau & Nấm",
      unit: "KG",
      physical: 15,
      hold: 0.3,
      consumedToday: 2.5,
      minThreshold: 3,
    },
    {
      id: "ING-TEA",
      warehouseId: "WH-Q1-DRY",
      name: "Trà đào & Trà thảo mộc",
      category: "Đồ khô & Đồ uống",
      unit: "PAK",
      physical: 24,
      hold: 0.5,
      consumedToday: 4,
      minThreshold: 5,
    },
    {
      id: "ING-NOODLE",
      warehouseId: "WH-Q1-DRY",
      name: "Mì trứng tươi thượng hạng",
      category: "Đồ khô & Đồ uống",
      unit: "KG",
      physical: 30,
      hold: 0.6,
      consumedToday: 5,
      minThreshold: 5,
    },
    {
      id: "ING-TOFU-SKIN",
      warehouseId: "WH-Q1-DRY",
      name: "Váng đậu chiên giòn",
      category: "Đồ khô & Đồ uống",
      unit: "KG",
      physical: 18,
      hold: 0.4,
      consumedToday: 3,
      minThreshold: 4,
    },
    {
      id: "ING-Q7-TOMYUM",
      warehouseId: "WH-Q7-COLD",
      name: "Cốt lẩu Thái Tomyum",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 16,
      hold: 0,
      consumedToday: 0,
      minThreshold: 4,
    },
    {
      id: "ING-Q7-SICHUAN",
      warehouseId: "WH-Q7-COLD",
      name: "Cốt lẩu Tứ Xuyên tê cay",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 14,
      hold: 0,
      consumedToday: 0,
      minThreshold: 4,
    },
    {
      id: "ING-Q7-MUSHROOM",
      warehouseId: "WH-Q7-COLD",
      name: "Nước hầm nấm dưỡng sinh",
      category: "Cốt lẩu & Gia vị",
      unit: "PAK",
      physical: 15,
      hold: 0,
      consumedToday: 0,
      minThreshold: 4,
    },
    {
      id: "ING-Q7-BEEF",
      warehouseId: "WH-Q7-COLD",
      name: "Ba chỉ bò Mỹ thái lát",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 12,
      hold: 0,
      consumedToday: 0,
      minThreshold: 3,
    },
    {
      id: "ING-Q7-SHANK",
      warehouseId: "WH-Q7-COLD",
      name: "Bắp bò hoa Úc",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 10,
      hold: 0,
      consumedToday: 0,
      minThreshold: 2.5,
    },
    {
      id: "ING-Q7-SHRIMP",
      warehouseId: "WH-Q7-COLD",
      name: "Tôm sú tươi sống",
      category: "Hải sản tươi sống",
      unit: "KG",
      physical: 8,
      hold: 0,
      consumedToday: 0,
      minThreshold: 2,
    },
    {
      id: "ING-Q7-SQUID",
      warehouseId: "WH-Q7-COLD",
      name: "Mực trứng Phan Thiết",
      category: "Hải sản tươi sống",
      unit: "KG",
      physical: 7,
      hold: 0,
      consumedToday: 0,
      minThreshold: 1.5,
    },
    {
      id: "ING-Q7-BALLS",
      warehouseId: "WH-Q7-COLD",
      name: "Đậu hũ phô mai & Bò viên",
      category: "Thịt & Viên thả lẩu",
      unit: "KG",
      physical: 11,
      hold: 0,
      consumedToday: 0,
      minThreshold: 2.5,
    },
    {
      id: "ING-Q7-VEGGIE",
      warehouseId: "WH-Q7-COLD",
      name: "Rau & Nấm lẩu tổng hợp",
      category: "Rau & Nấm",
      unit: "KG",
      physical: 14,
      hold: 0,
      consumedToday: 0,
      minThreshold: 3,
    },
    {
      id: "ING-Q7-TEA",
      warehouseId: "WH-Q7-COLD",
      name: "Trà đào & Trà thảo mộc",
      category: "Đồ khô & Đồ uống",
      unit: "PAK",
      physical: 20,
      hold: 0,
      consumedToday: 0,
      minThreshold: 5,
    },
    {
      id: "ING-Q7-NOODLE",
      warehouseId: "WH-Q7-COLD",
      name: "Mì trứng tươi thượng hạng",
      category: "Đồ khô & Đồ uống",
      unit: "KG",
      physical: 22,
      hold: 0,
      consumedToday: 0,
      minThreshold: 5,
    },
    {
      id: "ING-Q7-TOFU-SKIN",
      warehouseId: "WH-Q7-COLD",
      name: "Váng đậu chiên giòn",
      category: "Đồ khô & Đồ uống",
      unit: "KG",
      physical: 14,
      hold: 0,
      consumedToday: 0,
      minThreshold: 4,
    },
  ];
}

const IMG_TOMYUM =
  "https://images.unsplash.com/photo-1547928576-a4a33237cbc3" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_SICHUAN =
  "https://images.unsplash.com/photo-1569718212165-3a8278d5f624" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_MUSHROOM_POT =
  "https://images.unsplash.com/photo-1547592166-23ac45744acd" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_BEEF_BELLY =
  "https://images.unsplash.com/photo-1544025162-d76694265947" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_BEEF_SHANK =
  "https://images.unsplash.com/photo-1588168333986-5078d3ae3976" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_SHRIMP =
  "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_SQUID =
  "https://images.unsplash.com/photo-1559847844-5315695dadae" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_BALLS =
  "https://images.unsplash.com/photo-1529042410759-befb1204b468" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_VEGGIE =
  "https://images.unsplash.com/photo-1540420773420-3366772f4999" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_TEA =
  "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_NOODLES =
  "https://images.unsplash.com/photo-1612927601601-6638404737ce" +
  "?w=600&auto=format&fit=crop&q=80";
const IMG_TOFU_SKIN =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c" +
  "?w=600&auto=format&fit=crop&q=80";

/** Builds hotpot À la carte menu catalog with modifiers and BOM. */
function buildMenuItems(): readonly MenuItem[] {
  return [
    {
      id: "MENU-01",
      category: "Nước lẩu",
      station: "HOT_POT",
      name: "Lẩu Thái Tomyum Chua Cay",
      description: "Nước dùng nấu từ sả, lá chanh, riềng tươi và cốt dừa béo.",
      price: 189000,
      isAvailable: true,
      imageUrl: IMG_TOMYUM,
      badge: "BEST_SELLER",
      modifiers: [
        { id: "MOD-1", name: "Ít cay", quantityFactor: 1, additionalPrice: 0 },
        { id: "MOD-2", name: "Cay vừa", quantityFactor: 1, additionalPrice: 0 },
        {
          id: "MOD-3",
          name: "Siêu cay",
          quantityFactor: 1,
          additionalPrice: 0,
        },
      ],
      bom: [
        {
          ingredientId: "ING-TOMYUM",
          ingredientName: "Cốt lẩu Thái Tomyum",
          baseQuantity: 0.5,
          unit: "PAK",
        },
      ],
    },
    {
      id: "MENU-02",
      category: "Nước lẩu",
      station: "HOT_POT",
      name: "Lẩu Tứ Xuyên Tê Cay",
      description: "Vị hoa tiêu đặc trưng kết hợp thảo mộc hầm 8 tiếng.",
      price: 199000,
      isAvailable: true,
      imageUrl: IMG_SICHUAN,
      badge: "HOT",
      modifiers: [
        { id: "MOD-1", name: "Cay dịu", quantityFactor: 1, additionalPrice: 0 },
        {
          id: "MOD-2",
          name: "Chuẩn vị",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-3",
          name: "Thêm váng dầu cay",
          quantityFactor: 1.2,
          additionalPrice: 19000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-SICHUAN",
          ingredientName: "Cốt lẩu Tứ Xuyên tê cay",
          baseQuantity: 0.5,
          unit: "PAK",
        },
      ],
    },
    {
      id: "MENU-03",
      category: "Nước lẩu",
      station: "HOT_POT",
      name: "Lẩu Nấm Dưỡng Sinh",
      description: "Nước hầm xương thanh ngọt cùng nấm đông cô và táo đỏ.",
      price: 179000,
      isAvailable: true,
      imageUrl: IMG_MUSHROOM_POT,
      modifiers: [
        {
          id: "MOD-1",
          name: "Thanh đạm",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Thêm thảo mộc",
          quantityFactor: 1.15,
          additionalPrice: 15000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-MUSHROOM",
          ingredientName: "Nước hầm nấm dưỡng sinh",
          baseQuantity: 0.5,
          unit: "PAK",
        },
      ],
    },
    {
      id: "MENU-04",
      category: "Thịt nhúng",
      station: "COLD_PREP",
      name: "Ba Chỉ Bò Mỹ Cuộn",
      description:
        "Thịt bò Mỹ cắt lát mỏng vân mỡ đều, nhúng 10 giây mềm ngọt.",
      price: 119000,
      isAvailable: true,
      imageUrl: IMG_BEEF_BELLY,
      badge: "HOT",
      modifiers: [
        {
          id: "MOD-1",
          name: "Đĩa nhỏ (150g)",
          quantityFactor: 0.75,
          additionalPrice: -20000,
        },
        {
          id: "MOD-2",
          name: "Tiêu chuẩn (200g)",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-3",
          name: "Đĩa lớn (300g)",
          quantityFactor: 1.5,
          additionalPrice: 55000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-BEEF",
          ingredientName: "Ba chỉ bò Mỹ thái lát",
          baseQuantity: 0.2,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-05",
      category: "Thịt nhúng",
      station: "COLD_PREP",
      name: "Bắp Bò Hoa Úc",
      description: "Thớ thịt giòn sần sật, gân hoa đan xen không ngấy.",
      price: 139000,
      isAvailable: true,
      imageUrl: IMG_BEEF_SHANK,
      badge: "BEST_SELLER",
      modifiers: [
        {
          id: "MOD-1",
          name: "Tiêu chuẩn (200g)",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Đĩa lớn (300g)",
          quantityFactor: 1.5,
          additionalPrice: 65000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-SHANK",
          ingredientName: "Bắp bò hoa Úc",
          baseQuantity: 0.2,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-06",
      category: "Hải sản",
      station: "COLD_PREP",
      name: "Tôm Sú Tươi Sống",
      description: "Tôm sú size lớn thịt săn chắc, ngọt thanh tự nhiên.",
      price: 145000,
      isAvailable: true,
      imageUrl: IMG_SHRIMP,
      modifiers: [
        {
          id: "MOD-1",
          name: "Nguyên con (250g)",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Bóc sẵn vỏ (250g)",
          quantityFactor: 1,
          additionalPrice: 15000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-SHRIMP",
          ingredientName: "Tôm sú tươi sống",
          baseQuantity: 0.25,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-07",
      category: "Hải sản",
      station: "COLD_PREP",
      name: "Mực Trứng Phan Thiết",
      description: "Mực trứng nguyên con tươi giòn, nhúng lẩu Tomyum cực hợp.",
      price: 129000,
      isAvailable: false,
      imageUrl: IMG_SQUID,
      modifiers: [
        {
          id: "MOD-1",
          name: "Tiêu chuẩn (200g)",
          quantityFactor: 1,
          additionalPrice: 0,
        },
      ],
      bom: [
        {
          ingredientId: "ING-SQUID",
          ingredientName: "Mực trứng Phan Thiết",
          baseQuantity: 0.2,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-08",
      category: "Viên thả lẩu",
      station: "COLD_PREP",
      name: "Combo Đậu Hũ Phô Mai & Bò Viên",
      description: "Đậu hũ phô mai tan chảy cùng bò viên gân thủ công.",
      price: 79000,
      isAvailable: true,
      imageUrl: IMG_BALLS,
      badge: "NEW",
      modifiers: [
        {
          id: "MOD-1",
          name: "Tiêu chuẩn",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Phần lớn",
          quantityFactor: 1.5,
          additionalPrice: 35000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-BALLS",
          ingredientName: "Đậu hũ phô mai & Bò viên",
          baseQuantity: 0.25,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-09",
      category: "Rau & Nấm",
      station: "COLD_PREP",
      name: "Mẹt Rau & Nấm Tổng Hợp",
      description: "Cải thảo, tần ô, nấm kim châm, nấm đùi gà tươi sạch.",
      price: 69000,
      isAvailable: true,
      imageUrl: IMG_VEGGIE,
      modifiers: [
        {
          id: "MOD-1",
          name: "Phần vừa",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Thêm nhiều nấm",
          quantityFactor: 1.3,
          additionalPrice: 20000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-VEGGIE",
          ingredientName: "Rau & Nấm lẩu tổng hợp",
          baseQuantity: 0.3,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-10",
      category: "Đồ uống",
      station: "BAR",
      name: "Trà Đào Cam Sả Đá Tuyết",
      description: "Giải nhiệt tức thì khi ăn lẩu cay nóng.",
      price: 39000,
      isAvailable: true,
      imageUrl: IMG_TEA,
      modifiers: [
        {
          id: "MOD-1",
          name: "Bình thường",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Ít đường ít đá",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-3",
          name: "Thêm đào miếng",
          quantityFactor: 1.2,
          additionalPrice: 10000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-TEA",
          ingredientName: "Trà đào & Trà thảo mộc",
          baseQuantity: 0.25,
          unit: "PAK",
        },
      ],
    },
    {
      id: "MENU-11",
      category: "Đồ ăn kèm",
      station: "COLD_PREP",
      name: "Mì Trứng Tươi Thượng Hạng",
      description:
        "Mì trứng sợi tươi dai mềm, nhúng lẩu thấm đẫm vị nước dùng.",
      price: 25000,
      isAvailable: true,
      imageUrl: IMG_NOODLES,
      modifiers: [
        {
          id: "MOD-1",
          name: "Phần 1 vắt",
          quantityFactor: 1,
          additionalPrice: 0,
        },
        {
          id: "MOD-2",
          name: "Phần 2 vắt",
          quantityFactor: 2,
          additionalPrice: 20000,
        },
      ],
      bom: [
        {
          ingredientId: "ING-NOODLE",
          ingredientName: "Mì trứng tươi thượng hạng",
          baseQuantity: 0.15,
          unit: "KG",
        },
      ],
    },
    {
      id: "MENU-12",
      category: "Đồ ăn kèm",
      station: "COLD_PREP",
      name: "Váng Đậu Chiên Giòn (Tàu Hũ Ky)",
      description:
        "Váng đậu chiên phồng vàng rụm, nhúng lẩu béo ngậy thơm ngon.",
      price: 35000,
      isAvailable: true,
      imageUrl: IMG_TOFU_SKIN,
      modifiers: [
        {
          id: "MOD-1",
          name: "Đĩa tiêu chuẩn",
          quantityFactor: 1,
          additionalPrice: 0,
        },
      ],
      bom: [
        {
          ingredientId: "ING-TOFU-SKIN",
          ingredientName: "Váng đậu chiên giòn",
          baseQuantity: 0.1,
          unit: "KG",
        },
      ],
    },
  ];
}

/** Builds default promotional vouchers matching Marketing screen. */
function buildVouchers(): readonly Voucher[] {
  return [
    {
      code: "LAU10",
      campaignName: "Ưu đãi Khai trương Lẩu À la carte",
      discountType: "PERCENT",
      discountValue: 10,
      maxDiscountAmount: 100000,
      minOrderAmount: 200000,
      usageLimit: 100,
      heldCount: 0,
      consumedCount: 18,
      releasedCount: 3,
      validFrom: "2026-01-01",
      validUntil: "2026-12-31",
      branchId: null,
      isPublic: true,
      isActive: true,
    },
    {
      code: "GIAM50K",
      campaignName: "Tặng nhóm ăn lẩu từ 500k",
      discountType: "FIXED",
      discountValue: 50000,
      maxDiscountAmount: null,
      minOrderAmount: 500000,
      usageLimit: 50,
      heldCount: 0,
      consumedCount: 9,
      releasedCount: 1,
      validFrom: "2026-01-01",
      validUntil: "2026-12-31",
      branchId: null,
      isPublic: true,
      isActive: true,
    },
    {
      code: "VIP100K",
      campaignName: "Tri ân thành viên thân thiết",
      discountType: "FIXED",
      discountValue: 100000,
      maxDiscountAmount: null,
      minOrderAmount: 900000,
      usageLimit: 30,
      heldCount: 0,
      consumedCount: 4,
      releasedCount: 0,
      validFrom: "2026-01-01",
      validUntil: "2026-12-15",
      branchId: null,
      isPublic: false,
      isActive: true,
    },
  ];
}

/** Builds initial 6 role demo accounts with exact bitmasks from README.md. */
function buildUsers(): readonly UserAccount[] {
  return [
    {
      id: "USR-CUST",
      email: "khachhang@hotpot.vn",
      phone: "0901000001",
      fullName: "Minh Anh (Khách)",
      role: "CUSTOMER",
      bitmask: 9,
      status: "ACTIVE",
    },
    {
      id: "USR-CASHIER",
      email: "thungan@hotpot.vn",
      phone: "0901000002",
      fullName: "Nguyễn Văn An (Phục vụ)",
      role: "CASHIER",
      bitmask: 89,
      status: "ACTIVE",
    },
    {
      id: "USR-KITCHEN",
      email: "bep@hotpot.vn",
      phone: "0901000003",
      fullName: "Trần Thanh Tâm (Bếp trưởng)",
      role: "KITCHEN",
      bitmask: 17,
      status: "ACTIVE",
    },
    {
      id: "USR-MANAGER",
      email: "quanly@hotpot.vn",
      phone: "0901000004",
      fullName: "Lê Hoàng Nam (Quản lý)",
      role: "MANAGER",
      bitmask: 125,
      status: "ACTIVE",
    },
    {
      id: "USR-MKT",
      email: "marketing@hotpot.vn",
      phone: "0901000005",
      fullName: "Phạm Thảo Vy (Marketing)",
      role: "MARKETING",
      bitmask: 129,
      status: "ACTIVE",
    },
    {
      id: "USR-ADMIN",
      email: "doquoctrung2k@gmail.com",
      phone: "0901000006",
      fullName: "Đỗ Quốc Trung (Quản trị HTTT)",
      role: "ADMIN",
      bitmask: 255,
      status: "ACTIVE",
    },
  ];
}

/** Builds signed suppliers for procurement and warehouse goods receipts. */
function buildSuppliers(): readonly Supplier[] {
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
function buildPurchaseOrders(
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
function buildStocktakeHistory(pastDayIso: string): readonly StocktakeRecord[] {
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
function buildOrders(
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

/** Computes YYYY-MM-DD date offset from today for realistic primary expiry. */
function addDaysYmd(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

/** Attaches default supplier expiry and post-open shelf-life hours by group. */
function attachShelfLifeDefaults(
  items: readonly Ingredient[],
): readonly Ingredient[] {
  return items.map((ing) => {
    const cat = ing.category ?? "";
    let days = 180;
    let openedHours = 48;
    if (cat.includes("Rau")) {
      days = 5;
      openedHours = 24;
    } else if (cat.includes("Hải sản") || cat.includes("Thịt")) {
      days = 180;
      openedHours = 24;
    } else if (cat.includes("Cốt lẩu")) {
      days = 365;
      openedHours = 48;
    } else if (cat.includes("Đồ khô")) {
      days = 365;
      openedHours = 72;
    }
    return {
      ...ing,
      primaryExpiryDate: ing.primaryExpiryDate ?? addDaysYmd(days),
      openedShelfLifeHours: ing.openedShelfLifeHours ?? openedHours,
    };
  });
}

/** Builds standardized semi-finished prep batch templates governed by Admin. */
function buildPrepTemplates(): readonly PrepTemplate[] {
  return [
    {
      id: "PREP-TOMYUM",
      name: "Nồi nước dùng lẩu Thái Tomyum pha sẵn (10L)",
      sourceIngredientId: "ING-TOMYUM",
      sourceIngredientName: "Cốt lẩu Thái Tomyum",
      unit: "Nồi",
      prepShelfLifeHours: 12,
    },
    {
      id: "PREP-SICHUAN",
      name: "Nồi nước dùng lẩu Tứ Xuyên pha sẵn (10L)",
      sourceIngredientId: "ING-SICHUAN",
      sourceIngredientName: "Cốt lẩu Tứ Xuyên tê cay",
      unit: "Nồi",
      prepShelfLifeHours: 12,
    },
    {
      id: "PREP-BEEF",
      name: "Khay Ba chỉ bò Mỹ cuộn cắt lát chia sẵn",
      sourceIngredientId: "ING-BEEF",
      sourceIngredientName: "Ba chỉ bò Mỹ thái lát",
      unit: "Khay",
      prepShelfLifeHours: 24,
    },
    {
      id: "PREP-VEGGIE",
      name: "Mẹt Rau & Nấm rửa sạch đóng khay line lạnh",
      sourceIngredientId: "ING-VEGGIE",
      sourceIngredientName: "Rau & Nấm lẩu tổng hợp",
      unit: "Khay",
      prepShelfLifeHours: 16,
    },
  ];
}

/** Builds realistic initial shelf-life labels including near-expiry & overdue. */
function buildInitialShelfLifeLabels(now: number): readonly ShelfLifeLabel[] {
  const hourMs = 3600000;
  return [
    {
      id: "LBL-101",
      branchId: "CN-Q1",
      labelType: "RAW_OPENED",
      ingredientId: "ING-TOMYUM",
      itemName: "Cốt lẩu Thái Tomyum",
      batchQtyLabel: "1 gói đang dùng (1 PAK)",
      deductStockQty: 1,
      unit: "PAK",
      startedAt: new Date(now - 6 * hourMs).toISOString(),
      effectiveExpiryAt: new Date(now + 42 * hourMs).toISOString(),
      status: "ACTIVE",
      createdBy: "Trần Tuấn (Bếp)",
    },
    {
      id: "LBL-102",
      branchId: "CN-Q1",
      labelType: "PREP_BATCH",
      ingredientId: "ING-BEEF",
      prepTemplateId: "PREP-BEEF",
      itemName: "Khay Ba chỉ bò Mỹ cuộn cắt lát chia sẵn",
      batchQtyLabel: "2 khay (0.4 KG)",
      deductStockQty: 0.4,
      unit: "KG",
      startedAt: new Date(now - 20 * hourMs).toISOString(),
      effectiveExpiryAt: new Date(now + 4 * hourMs).toISOString(),
      status: "ACTIVE",
      createdBy: "Trần Tuấn (Bếp)",
    },
    {
      id: "LBL-103",
      branchId: "CN-Q1",
      labelType: "RAW_OPENED",
      ingredientId: "ING-VEGGIE",
      itemName: "Rau & Nấm lẩu tổng hợp",
      batchQtyLabel: "1 rổ sơ chế (0.5 KG)",
      deductStockQty: 0.5,
      unit: "KG",
      startedAt: new Date(now - 26 * hourMs).toISOString(),
      effectiveExpiryAt: new Date(now - 2 * hourMs).toISOString(),
      status: "PENDING_DISPOSAL",
      createdBy: "Trần Tuấn (Bếp)",
      disposalNote: "Quá hạn 24h sau khui, rau bị héo — chờ Quản lý duyệt hủy.",
      reportedAt: new Date(now - 30 * 60000).toISOString(),
    },
  ];
}

/** Builds initial customer reviews for the Reports Feedback tab. */
function buildReviews(now: number): readonly CustomerReview[] {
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
  };
}
