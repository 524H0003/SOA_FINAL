"""Structured Vietnamese demo catalog, inventory (KG/PAK), promotions, and review fixtures."""

from __future__ import annotations

import base64
from datetime import UTC, datetime, timedelta


def build_dish_svg_data_uri(title: str, subtitle: str, bg_hex: str, accent_hex: str) -> str:
    """Build a crisp inline SVG data URI dish card so images always load offline and via ngrok."""
    svg = (
        "<svg xmlns='http://www.w3.org/2000/svg' width='640' height='420' viewBox='0 0 640 420'>"
        f"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>"
        f"<stop offset='0%' stop-color='{bg_hex}'/><stop offset='100%' stop-color='{accent_hex}'/>"
        "</linearGradient></defs>"
        "<rect width='640' height='420' rx='24' fill='url(#g)'/>"
        "<circle cx='320' cy='180' r='96' fill='rgba(255,255,255,0.18)'/>"
        "<circle cx='320' cy='180' r='74' fill='rgba(255,255,255,0.92)'/>"
        f"<circle cx='320' cy='180' r='56' fill='{bg_hex}' opacity='0.88'/>"
        "<circle cx='298' cy='165' r='12' fill='rgba(255,255,255,0.45)'/>"
        f"<text x='320' y='322' text-anchor='middle' font-family='Arial, sans-serif' font-size='28' font-weight='700' fill='#ffffff'>{title}</text>"
        f"<text x='320' y='358' text-anchor='middle' font-family='Arial, sans-serif' font-size='17' fill='rgba(255,255,255,0.9)'>{subtitle}</text>"
        "</svg>"
    )
    encoded = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"


DISH_SPECS: tuple[dict[str, object], ...] = (
    {
        "name": "Lẩu Thái Tom Yum",
        "category": "Lẩu & Nhúng",
        "station": "HOT_POT",
        "price": "250000",
        "badge": "HOT",
        "description": "Nước lẩu chua cay chuẩn vị Thái, nấu từ sả, riềng, lá chanh và cốt me tươi.",
        "image_url": build_dish_svg_data_uri("Lẩu Thái Tom Yum", "Chua cay đậm đà · Bếp Nóng", "#C8102E", "#EA580C"),
        "recipe_steps": [
            "Đun sôi 1 PAK cốt lẩu Thái với 1.2 lít nước dùng xương.",
            "Thả sả cây đập dập, riềng lát, lá chanh và ớt hiểm.",
            "Trang trí ngò gai và phục vụ kèm nồi lẩu chuyên dụng.",
        ],
        "modifiers": [
            {"name": "Tiêu chuẩn", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
            {"name": "Nồi lớn (4-6 người)", "quantity_factor": "1.50", "price_delta": "60000", "is_active": True},
        ],
    },
    {
        "name": "Lẩu Nấm Dưỡng Sinh",
        "category": "Lẩu & Nhúng",
        "station": "HOT_POT",
        "price": "220000",
        "badge": "NEW",
        "description": "Nước lẩu thanh ngọt hầm từ các loại nấm quý, kỷ tử và táo đỏ.",
        "image_url": build_dish_svg_data_uri("Lẩu Nấm Dưỡng Sinh", "Thanh ngọt bổ dưỡng · Bếp Nóng", "#B45309", "#D97706"),
        "recipe_steps": [
            "Đun sôi 1 PAK cốt lẩu nấm với nước dùng thanh.",
            "Thêm táo đỏ, kỷ tử và kiểm tra độ ngọt dịu trước khi ra món.",
        ],
        "modifiers": [
            {"name": "Tiêu chuẩn", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
            {"name": "Nồi lớn (4-6 người)", "quantity_factor": "1.50", "price_delta": "50000", "is_active": True},
        ],
    },
    {
        "name": "Thịt Bò Mỹ Nhúng",
        "category": "Thịt & Hải Sản",
        "station": "COLD_PREP",
        "price": "160000",
        "badge": "BEST_SELLER",
        "description": "Ba chỉ bò Mỹ nhập khẩu thái lát mỏng vừa ăn, vân mỡ đan xen mềm ngọt.",
        "image_url": build_dish_svg_data_uri("Thịt Bò Mỹ Nhúng", "Nhập khẩu · Bếp Lạnh", "#991B1B", "#DC2626"),
        "recipe_steps": [
            "Kiểm tra tem Date trên khay ba chỉ bò Mỹ trước khi lấy ra.",
            "Cân đúng 0.25 KG, xếp cuộn tròn đều trên đĩa sứ lạnh.",
        ],
        "modifiers": [
            {"name": "Phần vừa (250g)", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
            {"name": "Phần lớn (400g)", "quantity_factor": "1.60", "price_delta": "85000", "is_active": True},
        ],
    },
    {
        "name": "Tôm Sú Tươi",
        "category": "Thịt & Hải Sản",
        "station": "COLD_PREP",
        "price": "185000",
        "badge": None,
        "description": "Tôm sú tươi sống chọn lọc, thịt chắc ngọt tự nhiên khi nhúng lẩu.",
        "image_url": build_dish_svg_data_uri("Tôm Sú Tươi", "Hải sản tươi sống · Bếp Lạnh", "#0369A1", "#0EA5E9"),
        "recipe_steps": [
            "Rửa sạch tôm sú, cắt râu gọn gàng và cân đủ 0.25 KG.",
            "Xếp lên khay đá lạnh kèm lát chanh tươi.",
        ],
        "modifiers": [
            {"name": "Tiêu chuẩn", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
        ],
    },
    {
        "name": "Nấm Kim Châm & Rau",
        "category": "Rau & Topping",
        "station": "COLD_PREP",
        "price": "65000",
        "badge": None,
        "description": "Nấm kim châm tươi giòn kết hợp cải thảo và rau xanh theo mùa.",
        "image_url": build_dish_svg_data_uri("Nấm Kim Châm & Rau", "Tươi sạch mỗi ngày · Bếp Lạnh", "#15803D", "#22C55E"),
        "recipe_steps": [
            "Cắt gốc nấm kim châm, rửa sạch và để ráo nước.",
            "Cân đủ 0.2 KG và xếp gọn ra đĩa rau tổng hợp.",
        ],
        "modifiers": [],
    },
    {
        "name": "Đậu Hũ Phô Mai",
        "category": "Rau & Topping",
        "station": "COLD_PREP",
        "price": "75000",
        "badge": "HOT",
        "description": "Viên đậu hũ cá nhân phô mai tan chảy béo ngậy, món khoái khẩu khi ăn lẩu.",
        "image_url": build_dish_svg_data_uri("Đậu Hũ Phô Mai", "Nhân phô mai tan chảy · Bếp Lạnh", "#CA8A04", "#EAB308"),
        "recipe_steps": [
            "Lấy đủ 1 PAK đậu hũ phô mai theo tem hạn dùng gần nhất (FEFO).",
            "Xếp ra đĩa lót xà lách và đưa ra quầy.",
        ],
        "modifiers": [],
    },
    {
        "name": "Trà Đào Cam Sả",
        "category": "Đồ Uống",
        "station": "BAR",
        "price": "45000",
        "badge": "BEST_SELLER",
        "description": "Trà đen ủ lạnh thanh mát hòa quyện đào ngâm giòn, cam vàng và hương sả.",
        "image_url": build_dish_svg_data_uri("Trà Đào Cam Sả", "Pha chế mát lạnh · Quầy Bar", "#C2410C", "#F97316"),
        "recipe_steps": [
            "Pha trà nền, thêm syrup đào và 0.1 PAK đào ngâm cắt miếng.",
            "Lắc đều với đá viên, trang trí nhánh sả tươi và lát cam.",
        ],
        "modifiers": [
            {"name": "Ít đường", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
            {"name": "Bình thường", "quantity_factor": "1.00", "price_delta": "0", "is_active": True},
        ],
    },
    {
        "name": "Nước Ép Dưa Hấu",
        "category": "Đồ Uống",
        "station": "BAR",
        "price": "40000",
        "badge": None,
        "description": "Nước ép dưa hấu tươi nguyên chất 100%, giải nhiệt tức thì.",
        "image_url": build_dish_svg_data_uri("Nước Ép Dưa Hấu", "Nguyên chất 100% · Quầy Bar", "#BE123C", "#F43F5E"),
        "recipe_steps": [
            "Lấy 0.3 KG dưa hấu tươi gọt vỏ, ép chậm lấy nước cốt.",
            "Rót ra ly cao kèm đá viên và lá bạc hà.",
        ],
        "modifiers": [],
    },
)

ING_SPECS: tuple[tuple[str, str, str, str, str, str, int], ...] = (
    ("Cốt Lẩu Thái", "Nước dùng", "PAK", "65000", "5.000", "100.000", 48),
    ("Cốt Lẩu Nấm", "Nước dùng", "PAK", "55000", "5.000", "80.000", 48),
    ("Ba Chỉ Bò Mỹ", "Thịt", "KG", "280000", "10.000", "100.000", 24),
    ("Tôm Sú Tươi", "Hải sản", "KG", "340000", "5.000", "50.000", 12),
    ("Nấm Kim Châm", "Rau & Nấm", "KG", "45000", "5.000", "4.000", 24),
    ("Đậu Hũ Phô Mai", "Topping", "PAK", "35000", "10.000", "60.000", 24),
    ("Đào Ngâm", "Pha chế", "PAK", "90000", "5.000", "100.000", 72),
    ("Dưa Hấu Tươi", "Trái cây", "KG", "25000", "5.000", "40.000", 24),
)

BOM_SPECS: tuple[tuple[str, str, str, str], ...] = (
    ("Lẩu Thái Tom Yum", "Cốt Lẩu Thái", "1.000", "PAK"),
    ("Lẩu Nấm Dưỡng Sinh", "Cốt Lẩu Nấm", "1.000", "PAK"),
    ("Thịt Bò Mỹ Nhúng", "Ba Chỉ Bò Mỹ", "0.250", "KG"),
    ("Tôm Sú Tươi", "Tôm Sú Tươi", "0.250", "KG"),
    ("Nấm Kim Châm & Rau", "Nấm Kim Châm", "0.200", "KG"),
    ("Đậu Hũ Phô Mai", "Đậu Hũ Phô Mai", "1.000", "PAK"),
    ("Trà Đào Cam Sả", "Đào Ngâm", "0.100", "PAK"),
    ("Nước Ép Dưa Hấu", "Dưa Hấu Tươi", "0.300", "KG"),
)

REVIEW_SPECS: tuple[dict[str, object], ...] = (
    {
        "table_number": "B01",
        "customer_name": "Nguyễn Minh Tuấn",
        "customer_phone": "0901234567",
        "rating": 5,
        "topic": "Món ăn",
        "comment": "Nước lẩu Thái đậm đà, thịt bò Mỹ tươi ngon.",
    },
    {
        "table_number": "B02",
        "customer_name": "Trần Thảo Vy",
        "customer_phone": "0912345678",
        "rating": 4,
        "topic": "Phục vụ",
        "comment": "Nhân viên phục vụ nhanh, nhiệt tình.",
    },
    {
        "table_number": "B03",
        "customer_name": "Lê Hoàng Nam",
        "customer_phone": "0987654321",
        "rating": 2,
        "topic": "Lên món chậm",
        "comment": "Giờ cao điểm lên đĩa thịt hơi chậm, mong nhà hàng hỗ trợ khắc phục.",
    },
    {
        "table_number": "VIP01",
        "customer_name": "Phạm Lan Anh",
        "customer_phone": "0938112233",
        "rating": 5,
        "topic": "Không gian",
        "comment": "Không gian sạch sẽ, thoáng mát cho nhóm bạn.",
    },
)


def build_campaign_specs(br_id: str) -> tuple[dict[str, object], ...]:
    """Build Vietnamese promo campaigns including public and VIP private codes."""
    now = datetime.now(UTC)
    return (
        {
            "code": "HOTPOT20",
            "name": "Giảm 20% khai trương",
            "branch_id": br_id,
            "discount_type": "PERCENT",
            "discount_value": "20",
            "max_discount": "100000",
            "min_order_amount": "150000",
            "starts_at": (now - timedelta(days=1)).isoformat(),
            "ends_at": (now + timedelta(days=30)).isoformat(),
            "usage_limit": 500,
            "is_public": True,
        },
        {
            "code": "GIAM50K",
            "name": "Giảm 50.000đ hóa đơn từ 300K",
            "branch_id": br_id,
            "discount_type": "FIXED_AMOUNT",
            "discount_value": "50000",
            "min_order_amount": "300000",
            "starts_at": (now - timedelta(days=1)).isoformat(),
            "ends_at": (now + timedelta(days=30)).isoformat(),
            "usage_limit": 300,
            "is_public": True,
        },
        {
            "code": "VIPPRIVATE",
            "name": "Ưu đãi riêng khách VIP",
            "branch_id": br_id,
            "discount_type": "PERCENT",
            "discount_value": "30",
            "max_discount": "150000",
            "min_order_amount": "200000",
            "starts_at": (now - timedelta(days=1)).isoformat(),
            "ends_at": (now + timedelta(days=30)).isoformat(),
            "usage_limit": 100,
            "is_public": False,
        },
    )
