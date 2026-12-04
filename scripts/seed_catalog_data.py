"""Structured Vietnamese demo catalog, inventory (KG/PAK), promotions, and review fixtures."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta


DISH_SPECS: tuple[dict[str, object], ...] = (
    {
        "name": "Lẩu Thái Tom Yum",
        "category": "Nước Lẩu",
        "station": "HOT_POT",
        "price": "250000",
        "badge": "HOT",
        "description": "Nước lẩu chua cay chuẩn vị Thái, nấu từ sả, riềng, lá chanh và cốt me tươi.",
        "image_url": "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?auto=format&fit=crop&w=800&q=80",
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
        "category": "Nước Lẩu",
        "station": "HOT_POT",
        "price": "220000",
        "badge": "NEW",
        "description": "Nước lẩu thanh ngọt hầm từ các loại nấm quý, kỷ tử và táo đỏ.",
        "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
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
        "name": "Ba Chỉ Bò Mỹ",
        "category": "Thịt",
        "station": "COLD_PREP",
        "price": "160000",
        "badge": "BEST_SELLER",
        "description": "Ba chỉ bò Mỹ nhập khẩu thái lát mỏng vừa ăn, vân mỡ đan xen mềm ngọt.",
        "image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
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
        "category": "Hải Sản",
        "station": "COLD_PREP",
        "price": "185000",
        "badge": None,
        "description": "Tôm sú tươi sống chọn lọc, thịt chắc ngọt tự nhiên khi nhúng lẩu.",
        "image_url": "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=800&q=80",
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
        "category": "Rau & Nấm",
        "station": "COLD_PREP",
        "price": "65000",
        "badge": None,
        "description": "Nấm kim châm tươi giòn kết hợp cải thảo và rau xanh theo mùa.",
        "image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
        "recipe_steps": [
            "Cắt gốc nấm kim châm, rửa sạch và để ráo nước.",
            "Cân đủ 0.2 KG và xếp gọn ra đĩa rau tổng hợp.",
        ],
        "modifiers": [],
    },
    {
        "name": "Đậu Hũ Phô Mai",
        "category": "Đồ ăn kèm",
        "station": "COLD_PREP",
        "price": "75000",
        "badge": "HOT",
        "description": "Viên đậu hũ cá nhân phô mai tan chảy béo ngậy, món khoái khẩu khi ăn lẩu.",
        "image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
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
        "image_url": "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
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
        "image_url": "https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=800&q=80",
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
    ("Ba Chỉ Bò Mỹ", "Ba Chỉ Bò Mỹ", "0.250", "KG"),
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
