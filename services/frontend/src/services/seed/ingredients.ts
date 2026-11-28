import type {
  Ingredient,
  PrepTemplate,
  ShelfLifeLabel,
  Warehouse,
} from "@/src/types/restaurant";

/** Builds warehouses for branches. */
export function buildWarehouses(): readonly Warehouse[] {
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
export function buildIngredients(): readonly Ingredient[] {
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

/** Computes YYYY-MM-DD date offset from today for realistic primary expiry. */
export function addDaysYmd(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

/** Attaches default supplier expiry and post-open shelf-life hours by group. */
export function attachShelfLifeDefaults(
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
export function buildPrepTemplates(): readonly PrepTemplate[] {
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
export function buildInitialShelfLifeLabels(
  now: number,
): readonly ShelfLifeLabel[] {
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
