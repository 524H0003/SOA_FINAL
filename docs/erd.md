 # ERD - Restaurant Management Microservices

## 1. Nguyên tắc kiến trúc

- Mỗi microservice sở hữu một database riêng, không dùng chung bảng hoặc schema vật lý.
- Foreign key vật lý chỉ được phép tồn tại giữa các bảng trong cùng một service.
- Tham chiếu sang service khác chỉ là ID logic, được đồng bộ/kiểm tra qua API hoặc event.
- Các cột có tiền tố `*_id` thuộc service khác được ghi là `logical_id` trong bảng dưới đây.
- Tất cả bảng dùng `UUID` làm khóa chính và `TIMESTAMPTZ` cho thời gian. Có thể thay bằng `BIGINT` nếu hệ thống đã chuẩn hóa theo ID số.

## 2. User & Auth Service (`user_auth_db`)

### 2.1 Bảng dữ liệu

| Bảng | Trường | Kiểu dữ liệu | Khóa / tham chiếu | Ràng buộc |
|---|---|---|---|---|
| `users` | `id`, `email`, `password_hash`, `full_name`, `phone`, `status`, `created_at`, `updated_at` | UUID, VARCHAR(255), VARCHAR(255), VARCHAR(150), VARCHAR(30), VARCHAR(20), TIMESTAMPTZ, TIMESTAMPTZ | PK: `id` | `email` UNIQUE NOT NULL; `password_hash` NOT NULL; `status` CHECK IN (`ACTIVE`, `LOCKED`, `DISABLED`); timestamps NOT NULL |
| `roles` | `id`, `name`, `description`, `created_at` | UUID, VARCHAR(50), TEXT, TIMESTAMPTZ | PK: `id` | `name` UNIQUE NOT NULL |
| `permissions` | `id`, `code`, `description` | UUID, VARCHAR(100), TEXT | PK: `id` | `code` UNIQUE NOT NULL |
| `user_roles` | `user_id`, `role_id`, `assigned_at` | UUID, UUID, TIMESTAMPTZ | PK: (`user_id`, `role_id`); FK nội bộ: `user_id` -> `users.id`, `role_id` -> `roles.id` | NOT NULL; ON DELETE CASCADE |
| `role_permissions` | `role_id`, `permission_id` | UUID, UUID | PK: (`role_id`, `permission_id`); FK nội bộ tới `roles`, `permissions` | NOT NULL; ON DELETE CASCADE |
| `refresh_tokens` | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at`, `created_at`, `device_info` | UUID, UUID, VARCHAR(255), TIMESTAMPTZ, TIMESTAMPTZ NULL, TIMESTAMPTZ, TEXT | PK: `id`; FK nội bộ: `user_id` -> `users.id` | `token_hash` UNIQUE NOT NULL; `expires_at` > `created_at`; revoke phải idempotent |

### 2.2 Quan hệ nội bộ

- `users` 1-n `refresh_tokens`.
- `users` n-n `roles` qua `user_roles`.
- `roles` n-n `permissions` qua `role_permissions`.

### 2.3 Mermaid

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
	}
	PERMISSIONS {
		UUID id PK
		VARCHAR code UK
		TEXT description
	}
	USER_ROLES {
		UUID user_id PK, FK
		UUID role_id PK, FK
		TIMESTAMPTZ assigned_at
	}
	ROLE_PERMISSIONS {
		UUID role_id PK, FK
		UUID permission_id PK, FK
	}
```

## 3. Restaurant Service (`restaurant_db`)

### 3.1 Bảng dữ liệu

| Bảng | Trường | Kiểu dữ liệu | Khóa / tham chiếu | Ràng buộc |
|---|---|---|---|---|
| `restaurants` | `id`, `name`, `address`, `phone`, `status`, `created_at`, `updated_at` | UUID, VARCHAR(150), TEXT, VARCHAR(30), VARCHAR(20), TIMESTAMPTZ, TIMESTAMPTZ | PK: `id` | `name` NOT NULL; `status` CHECK IN (`ACTIVE`, `INACTIVE`); phone tùy chọn |
| `table_areas` | `id`, `restaurant_id`, `name`, `description` | UUID, UUID, VARCHAR(80), TEXT | PK: `id`; FK nội bộ: `restaurant_id` -> `restaurants.id` | UNIQUE (`restaurant_id`, `name`); restaurant_id NOT NULL |
| `dining_tables` | `id`, `restaurant_id`, `area_id`, `table_number`, `capacity`, `status` | UUID, UUID, UUID NULL, VARCHAR(30), SMALLINT, VARCHAR(20) | PK: `id`; FK nội bộ: `restaurant_id` -> `restaurants.id`, `area_id` -> `table_areas.id` | UNIQUE (`restaurant_id`, `table_number`); capacity > 0; status CHECK IN (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `OUT_OF_SERVICE`) |
| `menus` | `id`, `restaurant_id`, `name`, `description`, `is_active`, `valid_from`, `valid_to` | UUID, UUID, VARCHAR(120), TEXT, BOOLEAN, TIMESTAMPTZ NULL, TIMESTAMPTZ NULL | PK: `id`; FK nội bộ: `restaurant_id` -> `restaurants.id` | name NOT NULL; valid_to > valid_from khi cả hai có giá trị |
| `categories` | `id`, `menu_id`, `parent_category_id`, `name`, `display_order`, `is_active` | UUID, UUID, UUID NULL, VARCHAR(100), INT, BOOLEAN | PK: `id`; FK nội bộ: `menu_id` -> `menus.id`, `parent_category_id` -> `categories.id` | UNIQUE (`menu_id`, `name`); display_order >= 0; không cho chu kỳ parent |
| `menu_items` | `id`, `category_id`, `name`, `description`, `price`, `image_url`, `is_available`, `created_at`, `updated_at` | UUID, UUID, VARCHAR(150), TEXT, DECIMAL(12,2), TEXT NULL, BOOLEAN, TIMESTAMPTZ, TIMESTAMPTZ | PK: `id`; FK nội bộ: `category_id` -> `categories.id` | price >= 0; name NOT NULL; `is_available` NOT NULL |
| `menu_item_ingredients` | `id`, `menu_item_id`, `ingredient_id`, `name_snapshot`, `base_quantity`, `unit` | UUID, UUID, UUID, VARCHAR(120), DECIMAL(12,3), VARCHAR(20) | PK: `id`; FK nội bộ: `menu_item_id` -> `menu_items.id`; `ingredient_id` là logical_id tới Inventory Service | UNIQUE (`menu_item_id`, `ingredient_id`); base_quantity > 0; ingredient_id NOT NULL |
| `item_modifiers` | `id`, `menu_item_ingredient_id`, `name`, `base_quantity_offset`, `additional_price`, `is_available` | UUID, UUID, VARCHAR(100), DECIMAL(12,3), DECIMAL(12,2), BOOLEAN | PK: `id`; FK nội bộ: `menu_item_ingredient_id` -> `menu_item_ingredients.id` | Mỗi dòng là một lựa chọn của một nguyên liệu, ví dụ `Ít`, `Bình thường`, `Nhiều`; UNIQUE (`menu_item_ingredient_id`, `name`); additional_price >= 0 |

### 3.2 Quan hệ nội bộ

- `restaurants` 1-n `table_areas`, `dining_tables`, `menus`.
- `table_areas` 1-n `dining_tables`; `area_id` có thể NULL nếu bàn chưa gán khu vực.
- `menus` 1-n `categories`; `categories` có quan hệ đệ quy 1-n qua `parent_category_id`.
- `categories` 1-n `menu_items`.
- `menu_items` 1-n `menu_item_ingredients`; `menu_item_ingredients` 1-n `item_modifiers`.
- Mỗi `item_modifier` là một lựa chọn mức nguyên liệu của món, ví dụ `Ít`, `Bình thường`, `Nhiều`.
- `menu_item_ingredients.base_quantity` là định lượng cơ bản do Restaurant Service sở hữu; lượng tùy chỉnh = `base_quantity + base_quantity_offset`.
- `ingredient_id` chỉ là logical_id tới Inventory Service; Restaurant không tạo FK vật lý tới Inventory.
- Không có FK vật lý từ Restaurant Service sang Order hoặc Inventory Service.

### 3.3 Mermaid

```mermaid
erDiagram
	RESTAURANTS ||--o{ TABLE_AREAS : contains
	RESTAURANTS ||--o{ DINING_TABLES : owns
	TABLE_AREAS o|--o{ DINING_TABLES : groups
	RESTAURANTS ||--o{ MENUS : publishes
	MENUS ||--o{ CATEGORIES : contains
	CATEGORIES o|--o{ CATEGORIES : parent_of
	CATEGORIES ||--o{ MENU_ITEMS : lists
	MENU_ITEMS ||--o{ MENU_ITEM_INGREDIENTS : uses
	MENU_ITEM_INGREDIENTS ||--o{ ITEM_MODIFIERS : supports

	RESTAURANTS { UUID id PK VARCHAR name TEXT address VARCHAR phone VARCHAR status }
	TABLE_AREAS { UUID id PK UUID restaurant_id FK VARCHAR name TEXT description }
	DINING_TABLES { UUID id PK UUID restaurant_id FK UUID area_id FK VARCHAR table_number SMALLINT capacity VARCHAR status }
	MENUS { UUID id PK UUID restaurant_id FK VARCHAR name TEXT description BOOLEAN is_active TIMESTAMPTZ valid_from TIMESTAMPTZ valid_to }
	CATEGORIES { UUID id PK UUID menu_id FK UUID parent_category_id FK VARCHAR name INT display_order BOOLEAN is_active }
	MENU_ITEMS {
		UUID id PK
		UUID category_id FK
		VARCHAR name
		TEXT description
		DECIMAL price
		TEXT image_url
		BOOLEAN is_available
	}
	MENU_ITEM_INGREDIENTS {
		UUID id PK
		UUID menu_item_id FK
		UUID ingredient_id
		VARCHAR name_snapshot
		DECIMAL base_quantity
		VARCHAR unit
	}
	ITEM_MODIFIERS {
		UUID id PK
		UUID menu_item_ingredient_id FK
		VARCHAR name
		DECIMAL base_quantity_offset
		DECIMAL additional_price
		BOOLEAN is_available
	}
```

## 4. Order Service (`order_db`)

### 4.1 Bảng dữ liệu

| Bảng | Trường | Kiểu dữ liệu | Khóa / tham chiếu | Ràng buộc |
|---|---|---|---|---|
| `orders` | `id`, `user_id`, `restaurant_id`, `table_id`, `status`, `subtotal`, `tax_amount`, `total_amount`, `notes`, `created_at`, `updated_at` | UUID, UUID, UUID, UUID NULL, VARCHAR(20), DECIMAL(12,2), DECIMAL(12,2), DECIMAL(12,2), TEXT NULL, TIMESTAMPTZ, TIMESTAMPTZ | PK: `id`; `user_id`, `restaurant_id`, `table_id` là logical_id | status CHECK IN (`PENDING`, `PREPARING`, `READY`, `SERVED`, `COMPLETED`, `CANCELLED`); monetary values >= 0; total = subtotal + tax_amount; user_id/restaurant_id NOT NULL |
| `order_items` | `id`, `order_id`, `menu_item_id`, `item_name_snapshot`, `unit_price`, `quantity`, `total`, `notes` | UUID, UUID, UUID, VARCHAR(150), DECIMAL(12,2), INT, DECIMAL(12,2), TEXT NULL | PK: `id`; FK nội bộ: `order_id` -> `orders.id`; `menu_item_id` là logical_id | quantity > 0; unit_price >= 0; total = (unit_price + SUM(order_item_options.additional_price)) * quantity; snapshot bắt buộc |
| `order_item_options` | `id`, `order_item_id`, `item_modifier_id`, `modifier_name_snapshot`, `additional_price`, `base_quantity_offset`, `quantity` | UUID, UUID, UUID, VARCHAR(100), DECIMAL(12,2), DECIMAL(12,3), INT | PK: `id`; FK nội bộ: `order_item_id` -> `order_items.id`; `item_modifier_id` là logical_id tới Restaurant Service | quantity > 0; additional_price >= 0; snapshot bắt buộc; base_quantity_offset snapshot tại thời điểm đặt món |
| `order_status_history` | `id`, `order_id`, `from_status`, `to_status`, `changed_by_user_id`, `reason`, `changed_at` | UUID, UUID, VARCHAR(20) NULL, VARCHAR(20), UUID, TEXT NULL, TIMESTAMPTZ | PK: `id`; FK nội bộ: `order_id` -> `orders.id`; `changed_by_user_id` là logical_id | from_status NULL chỉ cho trạng thái đầu; chuyển trạng thái phải hợp lệ; changed_at NOT NULL |

### 4.2 Quan hệ nội bộ và state machine

- `orders` 1-n `order_items`.
- `order_items` 1-n `order_item_options`.
- `orders` 1-n `order_status_history`.
- `order_items.total` được tính từ `unit_price` và tổng `order_item_options.additional_price`; Payment Service dùng snapshot này, không cần gọi Restaurant Service.
- Luồng hợp lệ: `PENDING -> PREPARING -> READY -> SERVED -> COMPLETED`.
- Có thể hủy từ `PENDING`, `PREPARING` hoặc `READY`; `COMPLETED` và `CANCELLED` là trạng thái kết thúc.
- `user_id`, `restaurant_id`, `table_id`, `menu_item_id`, `item_modifier_id`, `changed_by_user_id` chỉ là ID logic, không tạo FK vật lý.

### 4.3 Mermaid

```mermaid
erDiagram
	ORDERS ||--|{ ORDER_ITEMS : contains
	ORDER_ITEMS ||--o{ ORDER_ITEM_OPTIONS : customizes
	ORDERS ||--o{ ORDER_STATUS_HISTORY : records

	ORDERS {
		UUID id PK
		UUID user_id
		UUID restaurant_id
		UUID table_id
		VARCHAR status
		DECIMAL subtotal
		DECIMAL tax_amount
		DECIMAL total_amount
		TEXT notes
	}
	ORDER_ITEMS {
		UUID id PK
		UUID order_id FK
		UUID menu_item_id
		VARCHAR item_name_snapshot
		DECIMAL unit_price
		INT quantity
		DECIMAL total
		TEXT notes
	}
	ORDER_ITEM_OPTIONS {
		UUID id PK
		UUID order_item_id FK
		UUID item_modifier_id
		VARCHAR modifier_name_snapshot
		DECIMAL additional_price
		DECIMAL base_quantity_offset
		INT quantity
	}
	ORDER_STATUS_HISTORY {
		UUID id PK
		UUID order_id FK
		VARCHAR from_status
		VARCHAR to_status
		UUID changed_by_user_id
		TEXT reason
		TIMESTAMPTZ changed_at
	}
```

## 5. Inventory Service (`inventory_db`)

### 5.1 Bảng dữ liệu

| Bảng | Trường | Kiểu dữ liệu | Khóa / tham chiếu | Ràng buộc |
|---|---|---|---|---|
| `ingredients` | `id`, `name`, `unit`, `reorder_level`, `is_active`, `created_at` | UUID, VARCHAR(120), VARCHAR(20), DECIMAL(12,3), BOOLEAN, TIMESTAMPTZ | PK: `id` | name UNIQUE NOT NULL; unit NOT NULL; reorder_level >= 0 |
| `suppliers` | `id`, `name`, `contact_name`, `phone`, `email`, `address`, `is_active` | UUID, VARCHAR(150), VARCHAR(120), VARCHAR(30), VARCHAR(255), TEXT, BOOLEAN | PK: `id` | name NOT NULL; email hợp lệ nếu có |
| `stock_levels` | `id`, `ingredient_id`, `location_code`, `quantity_on_hand`, `reserved_quantity`, `unit_cost`, `updated_at` | UUID, UUID, VARCHAR(50), DECIMAL(12,3), DECIMAL(12,3), DECIMAL(12,2), TIMESTAMPTZ | PK: `id`; FK nội bộ: `ingredient_id` -> `ingredients.id` | UNIQUE (`ingredient_id`, `location_code`); quantities >= 0; reserved_quantity <= quantity_on_hand |
| `inventory_transactions` | `id`, `ingredient_id`, `supplier_id`, `transaction_type`, `quantity`, `unit_cost`, `reference_id`, `created_by_user_id`, `created_at`, `notes` | UUID, UUID, UUID NULL, VARCHAR(20), DECIMAL(12,3), DECIMAL(12,2) NULL, UUID NULL, UUID, TIMESTAMPTZ, TEXT NULL | PK: `id`; FK nội bộ: `ingredient_id` -> `ingredients.id`, `supplier_id` -> `suppliers.id`; `reference_id` và `created_by_user_id` là logical_id | type CHECK IN (`RECEIPT`, `ISSUE`, `ADJUSTMENT`, `WASTE`, `RETURN`); quantity > 0; supplier bắt buộc với RECEIPT |

### 5.2 Quan hệ nội bộ

- `ingredients` 1-n `stock_levels`, `inventory_transactions`.
- `suppliers` 1-n `inventory_transactions`; supplier có thể NULL cho các giao dịch không nhập hàng.
- `menu_item_ingredients.base_quantity` tại Restaurant Service là định lượng cơ bản duy nhất của món; Inventory nhận thông tin trừ kho từ Order Service hoặc event nghiệp vụ.
- `reference_id` có thể là logical `order_id` khi trừ kho theo đơn hàng.

### 5.3 Mermaid

```mermaid
erDiagram
	INGREDIENTS ||--o{ STOCK_LEVELS : tracked_in
	INGREDIENTS ||--o{ INVENTORY_TRANSACTIONS : changes
	SUPPLIERS o|--o{ INVENTORY_TRANSACTIONS : supplies

	INGREDIENTS {
		UUID id PK
		VARCHAR name
		VARCHAR unit
		DECIMAL reorder_level
		BOOLEAN is_active
	}
	STOCK_LEVELS {
		UUID id PK
		UUID ingredient_id FK
		VARCHAR location_code
		DECIMAL quantity_on_hand
		DECIMAL reserved_quantity
		DECIMAL unit_cost
		TIMESTAMPTZ updated_at
	}
	SUPPLIERS {
		UUID id PK
		VARCHAR name
		VARCHAR contact_name
		VARCHAR phone
		VARCHAR email
		TEXT address
		BOOLEAN is_active
	}
	INVENTORY_TRANSACTIONS {
		UUID id PK
		UUID ingredient_id FK
		UUID supplier_id FK
		VARCHAR transaction_type
		DECIMAL quantity
		DECIMAL unit_cost
		UUID reference_id
		UUID created_by_user_id
		TIMESTAMPTZ created_at
	}
```

## 6. Payment Service (`payment_db`)

### 6.1 Bảng dữ liệu

| Bảng | Trường | Kiểu dữ liệu | Khóa / tham chiếu | Ràng buộc |
|---|---|---|---|---|
| `invoices` | `id`, `order_id`, `customer_user_id`, `invoice_number`, `subtotal`, `tax_amount`, `total_amount`, `status`, `issued_at`, `due_at` | UUID, UUID, UUID, VARCHAR(40), DECIMAL(12,2), DECIMAL(12,2), DECIMAL(12,2), VARCHAR(20), TIMESTAMPTZ, TIMESTAMPTZ NULL | PK: `id`; `order_id`, `customer_user_id` là logical_id | invoice_number UNIQUE NOT NULL; status CHECK IN (`PENDING`, `PAID`, `PARTIALLY_PAID`, `VOID`, `REFUNDED`); amounts >= 0 |
| `payment_methods` | `id`, `user_id`, `method_type`, `provider`, `provider_token`, `last_four`, `is_default`, `created_at` | UUID, UUID, VARCHAR(20), VARCHAR(50) NULL, VARCHAR(255) NULL, CHAR(4) NULL, BOOLEAN, TIMESTAMPTZ | PK: `id`; `user_id` là logical_id | method_type CHECK IN (`CASH`, `VNPAY`, `MOMO`, `CARD`); provider_token không lưu dữ liệu thẻ nhạy cảm; user_id NOT NULL |
| `payments` | `id`, `invoice_id`, `payment_method_id`, `amount`, `currency`, `status`, `provider_transaction_id`, `paid_at`, `failure_reason`, `created_at` | UUID, UUID, UUID NULL, DECIMAL(12,2), CHAR(3), VARCHAR(20), VARCHAR(150) NULL, TIMESTAMPTZ NULL, TEXT NULL, TIMESTAMPTZ | PK: `id`; FK nội bộ: `invoice_id` -> `invoices.id`, `payment_method_id` -> `payment_methods.id` | amount > 0; status CHECK IN (`PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`); provider_transaction_id UNIQUE khi có |
| `refunds` | `id`, `payment_id`, `amount`, `reason`, `status`, `provider_refund_id`, `created_at`, `completed_at` | UUID, UUID, DECIMAL(12,2), TEXT, VARCHAR(20), VARCHAR(150) NULL, TIMESTAMPTZ, TIMESTAMPTZ NULL | PK: `id`; FK nội bộ: `payment_id` -> `payments.id` | amount > 0 và tổng refund không vượt payment.amount; status CHECK IN (`PENDING`, `SUCCESS`, `FAILED`); provider_refund_id UNIQUE khi có |

### 6.2 Quan hệ nội bộ

- `invoices` 1-n `payments` để hỗ trợ thanh toán nhiều lần hoặc nhiều kênh.
- `payment_methods` 1-n `payments`; `payment_method_id` có thể NULL cho thanh toán tiền mặt tại quầy nếu không lưu phương thức cá nhân.
- `payments` 1-n `refunds`.
- `order_id` và `customer_user_id` của invoice là logical_id tới Order Service và User & Auth Service.

### 6.3 Mermaid

```mermaid
erDiagram
	INVOICES ||--o{ PAYMENTS : receives
	PAYMENT_METHODS o|--o{ PAYMENTS : used_for
	PAYMENTS ||--o{ REFUNDS : may_have

	INVOICES {
		UUID id PK
		UUID order_id
		UUID customer_user_id
		VARCHAR invoice_number UK
		DECIMAL subtotal
		DECIMAL tax_amount
		DECIMAL total_amount
		VARCHAR status
		TIMESTAMPTZ issued_at
		TIMESTAMPTZ due_at
	}
	PAYMENT_METHODS {
		UUID id PK
		UUID user_id
		VARCHAR method_type
		VARCHAR provider
		VARCHAR provider_token
		CHAR last_four
		BOOLEAN is_default
		TIMESTAMPTZ created_at
	}
	PAYMENTS {
		UUID id PK
		UUID invoice_id FK
		UUID payment_method_id FK
		DECIMAL amount
		CHAR currency
		VARCHAR status
		VARCHAR provider_transaction_id
		TIMESTAMPTZ paid_at
		TEXT failure_reason
		TIMESTAMPTZ created_at
	}
	REFUNDS {
		UUID id PK
		UUID payment_id FK
		DECIMAL amount
		TEXT reason
		VARCHAR status
		VARCHAR provider_refund_id
		TIMESTAMPTZ created_at
		TIMESTAMPTZ completed_at
	}
```

## 7. Tóm tắt tham chiếu liên service

| Service / bảng | Cột logical_id | Service và bảng đích | Không tạo FK vật lý |
|---|---|---|---|
| Order / `orders` | `user_id` | User & Auth / `users.id` | Có |
| Order / `orders` | `restaurant_id`, `table_id` | Restaurant / `restaurants.id`, `dining_tables.id` | Có |
| Order / `order_items` | `menu_item_id` | Restaurant / `menu_items.id` | Có |
| Order / `order_item_options` | `item_modifier_id` | Restaurant / `item_modifiers.id` | Có |
| Restaurant / `menu_item_ingredients` | `ingredient_id` | Inventory / `ingredients.id` | Có |
| Restaurant / `item_modifiers` | `menu_item_ingredient_id` | nội bộ Restaurant / `menu_item_ingredients.id` | Không |
| Order / `order_status_history` | `changed_by_user_id` | User & Auth / `users.id` | Có |
| Inventory / `inventory_transactions` | `reference_id` | thường là Order / `orders.id` | Có |
| Inventory / `inventory_transactions` | `created_by_user_id` | User & Auth / `users.id` | Có |
| Payment / `invoices` | `order_id`, `customer_user_id` | Order / `orders.id`; User & Auth / `users.id` | Có |
| Payment / `payment_methods` | `user_id` | User & Auth / `users.id` | Có |

Việc kiểm tra tính tồn tại của các logical ID nên thực hiện tại application layer hoặc thông qua event-driven integration; không dùng cascade, join SQL hoặc transaction ACID xuyên database.
