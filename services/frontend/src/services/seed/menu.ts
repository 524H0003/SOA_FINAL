import type { MenuItem } from "@/src/types/restaurant";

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
export function buildMenuItems(): readonly MenuItem[] {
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
