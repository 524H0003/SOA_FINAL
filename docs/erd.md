# ERD - Restaurant Management Microservices

## 1. Nguyên tắc kiến trúc

* **Database per Service**: Mỗi microservice sở hữu một database riêng, độc lập hoàn toàn, không dùng chung bảng hoặc schema vật lý.

* **Ràng buộc khóa ngoại (Foreign Keys)**: FK vật lý chỉ được phép tồn tại giữa các bảng nằm trong **cùng một service**.

* **Tham chiếu liên Service (Cross-Service References)**:

  * Tham chiếu sang service khác chỉ là **ID logic** (ghi chú là `"logical_id"` trong sơ đồ).

  * Không vẽ đường nối quan hệ (relationship line) giữa các entity thuộc service khác nhau trong Mermaid.

  * Việc kiểm tra và đồng bộ dữ liệu giữa các service thực hiện qua API (REST/gRPC) hoặc Event-driven Architecture (Kafka/RabbitMQ).

* **Định dạng dữ liệu**: Tất cả các bảng dùng `UUID` làm khóa chính và `TIMESTAMPTZ` cho thời gian lưu trữ audit log (`created_at`, `updated_at`).

## 2. User & Auth Service (`user_auth_db`)

Quản lý người dùng, vai trò (Roles) và phân quyền chi tiết (Permissions).

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : contains

    USERS {
        UUID id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR full_name
        VARCHAR phone
        VARCHAR status
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ROLES {
        UUID id PK
        VARCHAR name UK
        TEXT description
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PERMISSIONS {
        UUID id PK
        VARCHAR code UK
        TEXT description
        TIMESTAMPTZ created_at
    }

    USER_ROLES {
        UUID user_id PK,FK
        UUID role_id PK,FK
        TIMESTAMPTZ assigned_at
    }

    ROLE_PERMISSIONS {
        UUID role_id PK,FK
        UUID permission_id PK,FK
    }
```

## 3. Restaurant Service (`restaurant_db`)

Quản lý thông tin nhà hàng, sơ đồ bàn/khu vực, thực đơn, danh mục món và các nhóm tùy chọn (Modifiers).

```mermaid
erDiagram
    RESTAURANTS ||--o{ TABLE_AREAS : contains
    RESTAURANTS ||--o{ MENUS : publishes

    TABLE_AREAS o|--o{ DINING_TABLES : groups
    
    MENUS ||--o{ CATEGORIES : contains
    CATEGORIES o|--o{ CATEGORIES : parent_of
    CATEGORIES ||--o{ MENU_ITEMS : lists
    
    MENU_ITEMS ||--o{ ITEM_MODIFIER_GROUPS : includes
    MODIFIER_GROUPS ||--o{ ITEM_MODIFIER_GROUPS : assigned_to
    MODIFIER_GROUPS ||--|{ MODIFIERS : contains

    RESTAURANTS { 
        UUID id PK 
        VARCHAR name 
        TEXT address 
        VARCHAR phone 
        VARCHAR operating_hours 
        TEXT description
        VARCHAR logo_url
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    TABLE_AREAS { 
        UUID id PK 
        UUID restaurant_id FK 
        VARCHAR name 
        TEXT description 
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    DINING_TABLES { 
        UUID id PK 
        UUID area_id FK 
        VARCHAR table_number 
        SMALLINT capacity 
        VARCHAR status 
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    MENUS { 
        UUID id PK 
        UUID restaurant_id FK 
        VARCHAR name 
        TEXT description 
        INT display_order 
        BOOLEAN is_active 
        TIMESTAMPTZ valid_from 
        TIMESTAMPTZ valid_to 
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    CATEGORIES { 
        UUID id PK 
        UUID menu_id FK 
        UUID parent_category_id FK 
        VARCHAR name 
        TEXT description
        INT display_order 
        BOOLEAN is_active 
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    MENU_ITEMS {
        UUID id PK
        UUID category_id FK
        VARCHAR name
        TEXT description
        DECIMAL sell_price
        DECIMAL cost_price
        INT preparation_time
        INT display_order 
        VARCHAR special_note
        TEXT image_url
        BOOLEAN is_available
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    MODIFIER_GROUPS {
        UUID id PK
        UUID restaurant_id FK
        VARCHAR name
        BOOLEAN is_required
        INT min_selection
        INT max_selection
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    MODIFIERS {
        UUID id PK
        UUID modifier_group_id FK
        VARCHAR name
        DECIMAL price
        BOOLEAN is_available
        INT display_order
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ITEM_MODIFIER_GROUPS {
        UUID menu_item_id PK,FK
        UUID modifier_group_id PK,FK
    }
```

## 4. Order Service (`order_db`)

Quản lý đơn hàng, các món được chọn, tùy chọn kèm theo và lịch sử chuyển trạng thái đơn hàng.

```mermaid
erDiagram
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o{ ORDER_STATUS_HISTORY : records
    ORDERS ||--o{ ORDER_INGREDIENT_PICKS : tracks_inventory
    ORDER_ITEMS ||--o{ ORDER_ITEM_OPTIONS : customizes
    ORDER_ITEMS ||--o{ ORDER_INGREDIENT_PICKS : requires

    ORDERS {
        UUID id PK
        VARCHAR order_number
        UUID table_id "logical_id"
        UUID user_id "logical_id"
        VARCHAR order_type
        VARCHAR status
        DECIMAL subtotal
        DECIMAL discount_amount
        DECIMAL tax_amount
        DECIMAL total_amount
        TEXT notes
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    
    ORDER_ITEMS {
        UUID id PK
        UUID order_id FK
        UUID menu_item_id "logical_id"
        VARCHAR item_name_snapshot
        DECIMAL unit_price
        INT quantity
        DECIMAL total_price
        VARCHAR status
        TEXT notes
        TIMESTAMPTZ created_at
    }

    ORDER_ITEM_OPTIONS {
        UUID id PK
        UUID order_item_id FK
        UUID modifier_id "logical_id"
        VARCHAR modifier_group_name_snapshot
        VARCHAR modifier_name_snapshot
        DECIMAL additional_price
        INT quantity
    }

    ORDER_INGREDIENT_PICKS {
        UUID id PK
        UUID order_id FK
        UUID order_item_id FK
        UUID ingredient_id "logical_id"
        UUID source_batch_id "logical_id"
        VARCHAR source_location_code
        DECIMAL picked_quantity
        UUID picked_by_user_id "logical_id"
        TIMESTAMPTZ picked_at
        TEXT notes
    }

    ORDER_STATUS_HISTORY {
        UUID id PK
        UUID order_id FK
        VARCHAR from_status
        VARCHAR to_status
        UUID changed_by_user_id "logical_id"
        TEXT reason
        TIMESTAMPTZ changed_at
    }
```

## 5. Inventory Service (`inventory_db`)

Quản lý danh mục nguyên liệu, công thức món ăn (Recipes/BOM), nhà cung cấp, lô hàng nhập kho (Batches), mức tồn kho và lịch sử xuất/nhập.

```mermaid
erDiagram
    INGREDIENTS ||--o{ RECIPES : used_in
    SUPPLIERS ||--o{ INVENTORY_BATCHES : supplies
    INGREDIENTS ||--o{ INVENTORY_BATCHES : consists_of
    INGREDIENTS ||--o{ STOCK_LEVELS : monitored_in
    INVENTORY_BATCHES ||--o{ INVENTORY_TRANSACTIONS : batch_records
    INGREDIENTS ||--o{ INVENTORY_TRANSACTIONS : changes
    SUPPLIERS ||--o{ INVENTORY_TRANSACTIONS : supplies

    INGREDIENTS {
        UUID restaurant_id "logical_id"
        UUID id PK
        VARCHAR code
        VARCHAR name
        VARCHAR unit
        DECIMAL reorder_level
        DECIMAL cost_price
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    RECIPES {
        UUID menu_item_id PK "logical_id" 
        UUID restaurant_id "logical_id"
        UUID ingredient_id FK,PK
        DECIMAL quantity_required
        VARCHAR unit
    }

    SUPPLIERS {
        UUID id PK
        VARCHAR code
        VARCHAR name
        VARCHAR tax_code
        VARCHAR contact_name
        VARCHAR phone
        VARCHAR email
        TEXT address
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    INVENTORY_BATCHES {
        UUID restaurant_id "logical_id"
        UUID id PK
        UUID ingredient_id FK
        UUID supplier_id FK
        VARCHAR lot_number
        DECIMAL received_quantity
        DECIMAL remaining_quantity
        DECIMAL unit_cost
        TIMESTAMPTZ received_at
        DATE expiration_date
        VARCHAR status
        TIMESTAMPTZ created_at
    }

    STOCK_LEVELS {
        UUID id PK
        UUID restaurant_id "logical_id"
        UUID ingredient_id FK
        VARCHAR location_code
        DECIMAL quantity_on_hand
        DECIMAL reserved_quantity
        TIMESTAMPTZ updated_at
    }

    INVENTORY_TRANSACTIONS {
        UUID id PK
        UUID restaurant_id "logical_id"
        UUID ingredient_id FK
        UUID batch_id FK
        UUID supplier_id FK
        VARCHAR location_code
        VARCHAR transaction_type
        DECIMAL quantity
        DECIMAL unit_cost
        VARCHAR reference_type
        UUID reference_id "logical_id"
        UUID created_by_user_id "logical_id"
        TEXT notes
        TIMESTAMPTZ created_at
    }
```

## 6. Payment Service (`payment_db`)

Quản lý hóa đơn tài chính, phương thức thanh toán của người dùng và lịch sử giao dịch thanh toán.

```mermaid
erDiagram
    INVOICES ||--o{ PAYMENTS : receives
    PAYMENT_METHODS o|--o{ PAYMENTS : used_for

    INVOICES {
        UUID id PK
        UUID restaurant_id "logical_id"
        UUID order_id "logical_id"
        UUID customer_user_id "logical_id"
        VARCHAR invoice_number UK
        DECIMAL subtotal
        DECIMAL discount_amount
        DECIMAL service_charge_amount
        DECIMAL tax_amount
        DECIMAL total_amount
        VARCHAR status
        TIMESTAMPTZ issued_at
        TIMESTAMPTZ due_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PAYMENT_METHODS {
        UUID id PK
        UUID user_id "logical_id"
        VARCHAR method_type
        VARCHAR provider
        VARCHAR provider_token
        BOOLEAN is_default
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PAYMENTS {
        UUID id PK
        UUID restaurant_id "logical_id"
        UUID invoice_id FK
        UUID payment_method_id FK
        VARCHAR payment_type
        DECIMAL amount
        VARCHAR status
        VARCHAR provider_transaction_id
        TIMESTAMPTZ paid_at
        TEXT failure_reason
        TIMESTAMPTZ created_at
    }
```

## 7. Promotion Service (`promotion_db`)

Quản lý các chương trình khuyến mãi, mã giảm giá (Vouchers/Coupons), điều kiện áp dụng, giới hạn theo người dùng và lịch sử sử dụng khuyến mãi.

```mermaid
erDiagram
    PROMOTIONS ||--o{ PROMOTION_ITEMS : applies_to
    PROMOTIONS ||--o{ PROMOTION_USERS : targets_user
    PROMOTIONS ||--o{ PROMOTION_USAGES : records

    PROMOTIONS {
        UUID id PK
        UUID restaurant_id "logical_id"
        VARCHAR code UK
        VARCHAR name
        TEXT description
        VARCHAR discount_type 
        DECIMAL discount_value
        DECIMAL max_discount_amount
        DECIMAL min_order_amount
        
        INT buy_quantity
        INT get_quantity 
        UUID reward_item_id "logical_id"

        VARCHAR applicable_days
        TIME daily_start_time
        TIME daily_end_time

        INT usage_limit 
        INT usage_count 
        INT user_usage_limit
        
        BOOLEAN is_active
        TIMESTAMPTZ start_time
        TIMESTAMPTZ end_time
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PROMOTION_ITEMS {
        UUID promotion_id PK,FK
        VARCHAR target_type
        UUID target_id "logical_id"
    }

    PROMOTION_USERS {
        UUID id PK
        UUID promotion_id FK
        UUID user_id "logical_id"
        BOOLEAN is_used
        TIMESTAMPTZ assigned_at
    }

    PROMOTION_USAGES {
        UUID id PK
        UUID promotion_id FK
        UUID order_id "logical_id"
        UUID user_id "logical_id"
        DECIMAL discount_amount
        TIMESTAMPTZ used_at
    }
