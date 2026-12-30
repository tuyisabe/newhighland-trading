-- ============================================================
-- NEWHIGHLAND SERVICE & TRADING — MySQL 8+ Production Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS newhighland_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE newhighland_db;

-- 1. Users (Admin, Agent, Customer)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'AGENT', 'CUSTOMER') NOT NULL DEFAULT 'CUSTOMER',
  address VARCHAR(255) DEFAULT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  permissions_json TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
);

-- 2. Categories (Fruits, Vegetables, Meat)
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(500) DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Products
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(500) DEFAULT NULL,
  estimated_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  unit VARCHAR(40) NOT NULL DEFAULT 'kg',
  stock_status ENUM('IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK') NOT NULL DEFAULT 'IN_STOCK',
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  INDEX idx_products_category (category_id),
  INDEX idx_products_featured (is_featured)
);

-- 4. Customer Shopping Lists
CREATE TABLE IF NOT EXISTS shopping_lists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lists_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shopping_list_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  list_id INT NOT NULL,
  product_id INT DEFAULT NULL,
  custom_name VARCHAR(140) NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
  unit VARCHAR(40) NOT NULL DEFAULT 'kg',
  notes VARCHAR(255) DEFAULT NULL,
  CONSTRAINT fk_list_items_list FOREIGN KEY (list_id) REFERENCES shopping_lists(id) ON DELETE CASCADE,
  CONSTRAINT fk_list_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 5. Orders
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_ref VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  assigned_agent_id INT DEFAULT NULL,
  status ENUM(
    'ORDER_RECEIVED',
    'ORDER_UNDER_REVIEW',
    'SHOPPING_IN_PROGRESS',
    'PRICE_CONFIRMED',
    'AWAITING_CUSTOMER_CONFIRMATION',
    'ORDER_BEING_PREPARED',
    'READY_FOR_DELIVERY',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'ORDER_RECEIVED',
  delivery_address VARCHAR(300) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  special_instructions TEXT DEFAULT NULL,
  agent_notes TEXT DEFAULT NULL,
  admin_notes TEXT DEFAULT NULL,
  estimated_subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 2000,
  estimated_total DECIMAL(12, 2) NOT NULL DEFAULT 0,
  actual_purchase_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
  final_subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
  final_total DECIMAL(12, 2) NOT NULL DEFAULT 0,
  gross_profit DECIMAL(12, 2) NOT NULL DEFAULT 0,
  customer_confirmed_at DATETIME DEFAULT NULL,
  prices_approved_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_orders_agent FOREIGN KEY (assigned_agent_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_agent (assigned_agent_id),
  INDEX idx_orders_status (status)
);

-- 6. Requested Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT DEFAULT NULL,
  product_name VARCHAR(140) NOT NULL,
  category_name VARCHAR(80) DEFAULT NULL,
  quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
  unit VARCHAR(40) NOT NULL DEFAULT 'kg',
  estimated_unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  estimated_line_total DECIMAL(12, 2) NOT NULL DEFAULT 0,
  final_unit_price DECIMAL(12, 2) DEFAULT NULL,
  final_line_total DECIMAL(12, 2) DEFAULT NULL,
  availability_status ENUM('AVAILABLE', 'UNAVAILABLE', 'SUBSTITUTION_PROPOSED', 'SUBSTITUTION_APPROVED', 'SUBSTITUTION_REJECTED') NOT NULL DEFAULT 'AVAILABLE',
  notes VARCHAR(255) DEFAULT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 7. Agent Purchase Submissions (Actual purchased items & cost -> Admin review & final pricing)
CREATE TABLE IF NOT EXISTS agent_purchase_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  order_item_id INT DEFAULT NULL,
  agent_id INT NOT NULL,
  product_name VARCHAR(140) NOT NULL,
  category_name VARCHAR(80) NOT NULL,
  image_url VARCHAR(500) DEFAULT NULL,
  actual_purchase_price DECIMAL(12, 2) NOT NULL,
  quantity_purchased DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'kg',
  supplier_name VARCHAR(140) DEFAULT NULL,
  agent_notes TEXT DEFAULT NULL,
  final_selling_price DECIMAL(12, 2) DEFAULT NULL,
  admin_review_notes TEXT DEFAULT NULL,
  review_status ENUM('PENDING_ADMIN_REVIEW', 'APPROVED', 'REJECTED', 'REQUIRES_CORRECTION') NOT NULL DEFAULT 'PENDING_ADMIN_REVIEW',
  reviewed_by_admin_id INT DEFAULT NULL,
  reviewed_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sub_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_order_item FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE SET NULL,
  CONSTRAINT fk_sub_agent FOREIGN KEY (agent_id) REFERENCES users(id),
  CONSTRAINT fk_sub_admin FOREIGN KEY (reviewed_by_admin_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_sub_order (order_id),
  INDEX idx_sub_agent (agent_id),
  INDEX idx_sub_status (review_status)
);

-- 8. Product Substitutions (when requested product is unavailable)
CREATE TABLE IF NOT EXISTS substitutions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  order_item_id INT NOT NULL,
  agent_id INT NOT NULL,
  original_product_name VARCHAR(140) NOT NULL,
  suggested_product_name VARCHAR(140) NOT NULL,
  suggested_quantity DECIMAL(10, 2) NOT NULL,
  suggested_unit VARCHAR(40) NOT NULL,
  estimated_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  reason TEXT DEFAULT NULL,
  customer_status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  customer_response_note VARCHAR(255) DEFAULT NULL,
  responded_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_subst_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_subst_item FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
  CONSTRAINT fk_subst_agent FOREIGN KEY (agent_id) REFERENCES users(id)
);

-- 9. Order Status History (Audit Trail & Tracking Timeline)
CREATE TABLE IF NOT EXISTS order_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  status VARCHAR(60) NOT NULL,
  changed_by_user_id INT DEFAULT NULL,
  changed_by_role VARCHAR(20) DEFAULT NULL,
  note TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_hist_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 10. In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'ORDER',
  link VARCHAR(255) DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user (user_id, is_read)
);

-- 11. WhatsApp Notification Log
CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT DEFAULT NULL,
  recipient_phone VARCHAR(40) NOT NULL,
  event_type VARCHAR(60) NOT NULL,
  message_body TEXT NOT NULL,
  delivery_status ENUM('SENT', 'SIMULATED', 'FAILED') NOT NULL DEFAULT 'SIMULATED',
  provider_response TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wa_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

-- 12. Activity Logs (Admin & Agent Recent Activities)
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  role VARCHAR(20) DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60) DEFAULT NULL,
  entity_id INT DEFAULT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_act_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 13. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) DEFAULT NULL,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('NEW', 'READ', 'RESOLVED') NOT NULL DEFAULT 'NEW',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. App Settings (e.g., default delivery fee)
CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


-- ============================================================
-- NEWHIGHLAND SERVICE & TRADING — MySQL Data Export
-- Generated: 2026-12-27T19:17:31.120Z
-- ============================================================

USE newhighland_db;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Table: settings (2 rows)
TRUNCATE TABLE `settings`;
INSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES ('delivery_fee', '2000', '2026-12-20 18:05:40');
INSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES ('admin_whatsapp', '+250788826615', '2026-12-20 18:05:40');

-- Table: users (6 rows)
TRUNCATE TABLE `users`;
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (1, 'Grace Mukamana', 'admin@newhighland.rw', '+250788100001', '$2a$10$I2hpEXycCxLS15alcgkU9OZjLYVjREIHlrb408Uo8qiVO6Q7nicUq', 'ADMIN', 'KG 7 Ave, Kimihurura, Kigali', 1, NULL, '2026-12-20 18:05:40', '2026-12-20 18:05:40', NULL);
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (2, 'Eric Ndayisaba', 'agent@newhighland.rw', '+250788200002', '$2a$10$pmtMo.9KePmT/AaoN8sM7uehFjecApNLI3HT/Wfq0BkMT9tzvYOV.', 'AGENT', 'Nyabugogo Market Hub, Kigali', 1, NULL, '2026-12-20 18:05:40', '2026-12-20 18:05:40', NULL);
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (3, 'Diane Uwimana', 'diane.agent@newhighland.rw', '+250788200003', '$2a$10$pmtMo.9KePmT/AaoN8sM7uehFjecApNLI3HT/Wfq0BkMT9tzvYOV.', 'AGENT', 'Kimironko Market Hub, Kigali', 1, NULL, '2026-12-20 18:05:40', '2026-12-20 18:05:40', NULL);
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (4, 'John Habimana', 'customer@newhighland.rw', '+250788300004', '$2a$10$xdJLLRVijab6pMLKzhwA.u6umRQwj4GjibO2is9qs7IZX6UG/tyKa', 'CUSTOMER', 'KG 15 Ave, Kacyiru, Kigali', 1, NULL, '2026-12-20 18:05:40', '2026-12-27 09:54:40', '/uploads/1798365280216-nziza.jpg');
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (5, 'Marie Claire Ingabire', 'marie@example.rw', '+250788300005', '$2a$10$xdJLLRVijab6pMLKzhwA.u6umRQwj4GjibO2is9qs7IZX6UG/tyKa', 'CUSTOMER', 'KK 19 Ave, Kicukiro, Kigali', 1, NULL, '2026-12-20 18:05:40', '2026-12-20 18:05:40', NULL);
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `address`, `is_active`, `permissions_json`, `created_at`, `updated_at`, `avatar_url`) VALUES (6, 'Lili', 'liki@gmail.com', '+25078383738', '$2a$10$Sg/N3ZZL32RvkplQluHu7uQcg3fsKGcBtCAmbDptHC4xhF3Q5Rnw.', 'CUSTOMER', NULL, 1, NULL, '2026-12-26 21:07:42', '2026-12-26 21:07:42', NULL);

-- Table: categories (3 rows)
TRUNCATE TABLE `categories`;
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image_url`, `sort_order`, `is_active`, `created_at`) VALUES (1, 'Fruits', 'fruits', 'Sun-ripened tropical and orchard fruits hand-picked daily for peak sweetness.', '/images/cat-fruits.jpg', 1, 1, '2026-12-20 18:05:40');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image_url`, `sort_order`, `is_active`, `created_at`) VALUES (2, 'Vegetables', 'vegetables', 'Crisp highland vegetables sourced directly from trusted local farms every morning.', '/images/cat-vegetables.jpg', 2, 1, '2026-12-20 18:05:40');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image_url`, `sort_order`, `is_active`, `created_at`) VALUES (3, 'Meat', 'meat', 'Hygienically butchered, fresh premium beef, poultry, and cuts delivered chilled.', '/images/cat-meat.jpg', 3, 1, '2026-12-20 18:05:40');

-- Table: products (16 rows)
TRUNCATE TABLE `products`;
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (1, 1, 'Sweet Mangoes', 'sweet-mangoes', 'Juicy, fiber-free golden mangoes bursting with tropical sweetness. Ideal for smoothies, desserts, or fresh slicing.', '/images/prod-mangoes.jpg', 2200, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (2, 1, 'Red Gala Apples', 'red-gala-apples', 'Crisp, aromatic red apples carefully selected for freshness, crunch, and balanced sweetness.', '/images/prod-apples.jpg', 2500, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (3, 1, 'Hass Avocados', 'hass-avocados', 'Creamy, rich highland Hass avocados ripened to perfection for toast, salads, and guacamole.', '/images/prod-avocados.jpg', 1800, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (4, 1, 'Sweet Ripe Bananas', 'sweet-ripe-bananas', 'Naturally sweet yellow bananas harvested fresh in tidy bunches for everyday energy.', '/images/prod-bananas.jpg', 1200, 'bunches', 'IN_STOCK', 1, 0, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (5, 1, 'Valencia Oranges', 'valencia-oranges', 'Vibrant, juice-packed oranges loaded with vitamin C and bright citrus flavor.', '/images/prod-oranges.jpg', 2000, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-26 20:38:58');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (6, 1, 'Golden Pineapple', 'golden-pineapple', 'Whole farm-fresh golden pineapple with fragrant aroma and sweet, tangy golden flesh.', '/images/prod-pineapple.jpg', 1500, 'pieces', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-26 20:39:11');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (7, 2, 'Ripe Vine Tomatoes', 'ripe-vine-tomatoes', 'Plump, ruby-red tomatoes with rich flavor for stews, sauces, and fresh salads.', '/images/prod-tomatoes.jpg', 1300, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (8, 2, 'Fresh Baby Spinach', 'fresh-baby-spinach', 'Tender, dark-green organic spinach bunches washed and packed crisp from the morning harvest.', '/images/prod-spinach.jpg', 800, 'bunches', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (9, 2, 'Highland Carrots', 'highland-carrots', 'Crunchy, naturally sweet orange carrots harvested fresh with vibrant green tops.', '/images/prod-carrots.jpg', 1000, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-26 20:38:49');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (10, 2, 'Red Onions', 'red-onions', 'Firm, aromatic red onions with layered sweetness and crisp texture for everyday cooking.', '/images/prod-onions.jpg', 1100, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-26 20:42:47');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (11, 2, 'Irish Highland Potatoes', 'irish-highland-potatoes', 'Clean, versatile Musanze highland potatoes ideal for roasting, boiling, mashing, or fries.', '/images/prod-potatoes.jpg', 900, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-26 20:38:31');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (12, 2, 'Mixed Bell Peppers', 'mixed-bell-peppers', 'Vibrant trio of crisp red, yellow, and green sweet bell peppers for stir-fries and salads.', '/images/prod-peppers.jpg', 2200, 'kg', 'LOW_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (13, 3, 'Fresh Beef Steak', 'fresh-beef-steak', 'Prime, lean marbled beef cut fresh to order by certified butchers and delivered chilled.', '/images/prod-beef.jpg', 6000, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (14, 3, 'Chicken Breast Fillet', 'chicken-breast-fillet', 'Skinless, boneless fresh chicken breasts prepared hygienically for grilling and meal prep.', '/images/prod-chicken.jpg', 5500, 'kg', 'IN_STOCK', 1, 1, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (15, 3, 'Minced Beef (Lean)', 'minced-beef-lean', 'Freshly ground lean beef ideal for burgers, pasta sauces, and family recipes.', '/images/prod-beef.jpg', 5200, 'kg', 'IN_STOCK', 1, 0, 1, '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `image_url`, `estimated_price`, `unit`, `stock_status`, `is_available`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES (16, 3, 'Whole Fresh Chicken', 'whole-fresh-chicken', 'Farm-raised whole cleaned chicken, fresh and ready for roasting or slow cooking.', '/images/prod-chicken.jpg', 7500, 'pieces', 'IN_STOCK', 1, 0, 1, '2026-12-20 18:05:40', '2026-12-26 20:42:33');

-- Table: shopping_lists (1 rows)
TRUNCATE TABLE `shopping_lists`;
INSERT INTO `shopping_lists` (`id`, `customer_id`, `name`, `notes`, `created_at`, `updated_at`) VALUES (1, 4, 'Weekly Family Essentials', 'Usual Sunday morning kitchen restock', '2026-12-20 18:05:40', '2026-12-20 18:51:09');

-- Table: shopping_list_items (5 rows)
TRUNCATE TABLE `shopping_list_items`;
INSERT INTO `shopping_list_items` (`id`, `list_id`, `product_id`, `custom_name`, `quantity`, `unit`, `notes`) VALUES (1, 1, 1, 'Sweet Mangoes', 2, 'kg', 'Ripe and sweet');
INSERT INTO `shopping_list_items` (`id`, `list_id`, `product_id`, `custom_name`, `quantity`, `unit`, `notes`) VALUES (2, 1, 7, 'Ripe Vine Tomatoes', 3, 'kg', 'Firm for sauces');
INSERT INTO `shopping_list_items` (`id`, `list_id`, `product_id`, `custom_name`, `quantity`, `unit`, `notes`) VALUES (3, 1, 13, 'Fresh Beef Steak', 1.5, 'kg', 'Lean cuts');
INSERT INTO `shopping_list_items` (`id`, `list_id`, `product_id`, `custom_name`, `quantity`, `unit`, `notes`) VALUES (4, 1, 10, 'Red Onions', 4, 'kg', NULL);
INSERT INTO `shopping_list_items` (`id`, `list_id`, `product_id`, `custom_name`, `quantity`, `unit`, `notes`) VALUES (5, 1, 10, 'Red Onions', 1, 'kg', NULL);

-- Table: orders (10 rows)
TRUNCATE TABLE `orders`;
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (1, '#NH00001', 5, 2, 'DELIVERED', 'KK 19 Ave, Kicukiro, Kigali', '+250788300005', 'Please select ripe mangoes ready to eat this week.', NULL, NULL, 20200, 2000, 22200, 16600, 20900, 22900, 4300, '2026-12-17 18:05:40', '2026-12-17 18:05:40', '2026-12-16 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (2, '#NH00002', 4, 2, 'DELIVERED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', 'Call when outside the blue gate. Firm avocados please.', NULL, NULL, 16600, 2000, 18600, 13800, 17250, 19250, 3450, NULL, '2026-12-20 18:30:15', '2026-12-20 12:05:40', '2026-12-20 18:46:54');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (3, '#NH00003', 4, 2, 'DELIVERED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', 'Pack leafy spinach separately so it stays crisp.', NULL, NULL, 5100, 2000, 7100, 0, 0, 0, 0, NULL, NULL, '2026-12-20 17:05:40', '2026-12-20 18:47:39');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (4, '#NH00004', 4, 2, 'DELIVERED', 'KG 99 Test Street, Kigali', '+250788999999', 'Smoke test order', NULL, NULL, 20500, 2000, 22500, 17000, 25000, 27000, 8000, '2026-12-20 18:06:26', '2026-12-20 18:06:26', '2026-12-20 18:06:26', '2026-12-20 18:48:18');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (5, '#NH00005', 4, 2, 'CANCELLED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', NULL, NULL, NULL, 30300, 2000, 32300, 0, 0, 0, 0, NULL, NULL, '2026-12-20 18:51:33', '2026-12-20 18:56:38');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (6, '#NH00006', 4, 2, 'DELIVERED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', NULL, NULL, '', 24800, 2000, 26800, 0, 0, 0, 0, NULL, NULL, '2026-12-20 18:52:44', '2026-12-20 19:00:00');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (7, '#NH00007', 6, 2, 'DELIVERED', 'Nyamirambo', '+25078383738', NULL, 'talk to ntwaza for delivery', '', 26950, 2000, 28950, 0, 26950, 28950, 0, NULL, NULL, '2026-12-26 21:09:06', '2026-12-26 21:19:27');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (8, '#NH00008', 4, NULL, 'CANCELLED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', NULL, NULL, NULL, 9000, 2000, 11000, 0, 9000, 11000, 0, NULL, NULL, '2026-12-27 09:41:28', '2026-12-27 09:41:52');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (9, '#NH00009', 4, 2, 'DELIVERED', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', NULL, NULL, '', 22800, 2000, 24800, 0, 22800, 24800, 0, NULL, NULL, '2026-12-27 09:55:38', '2026-12-27 10:00:32');
INSERT INTO `orders` (`id`, `order_ref`, `customer_id`, `assigned_agent_id`, `status`, `delivery_address`, `customer_phone`, `special_instructions`, `agent_notes`, `admin_notes`, `estimated_subtotal`, `delivery_fee`, `estimated_total`, `actual_purchase_cost`, `final_subtotal`, `final_total`, `gross_profit`, `customer_confirmed_at`, `prices_approved_at`, `created_at`, `updated_at`) VALUES (10, '#NH00010', 4, NULL, 'SHOPPING_IN_PROGRESS', 'KG 15 Ave, Kacyiru, Kigali', '+250788300004', NULL, NULL, '', 2800, 2000, 4800, 0, 2800, 4800, 0, NULL, NULL, '2026-12-27 18:21:40', '2026-12-27 18:23:21');

-- Table: order_items (35 rows)
TRUNCATE TABLE `order_items`;
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (1, 1, 2, 'Red Gala Apples', 'Fruits', 2, 'kg', 2500, 5000, 2500, 5000, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (2, 1, 7, 'Ripe Vine Tomatoes', 'Vegetables', 3, 'kg', 1300, 3900, 1300, 3900, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (3, 1, 13, 'Fresh Beef Steak', 'Meat', 2, 'kg', 6000, 12000, 6000, 12000, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (4, 2, 1, 'Sweet Mangoes', 'Fruits', 3, 'kg', 2200, 6600, 2250, 6750, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (5, 2, 3, 'Hass Avocados', 'Fruits', 2, 'kg', 1800, 3600, 1875, 3750, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (6, 2, 14, 'Chicken Breast Fillet', 'Meat', 1, 'kg', 5500, 5500, 5625, 6750, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (7, 3, 8, 'Fresh Baby Spinach', 'Vegetables', 2, 'bunches', 800, 1600, NULL, NULL, 'UNAVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (8, 3, 9, 'Highland Carrots', 'Vegetables', 1.5, 'kg', 1000, 1500, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (9, 3, 5, 'Valencia Oranges', 'Fruits', 1, 'kg', 2000, 2000, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (10, 4, 14, 'Apples', 'Fruits', 2, 'kg', 5500, 11000, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (11, 4, 2, 'Tomatoes', 'Vegetables', 3, 'kg', 2500, 7500, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (12, 4, 9, 'Beef', 'Meat', 2, 'kg', 1000, 2000, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (13, 5, 2, 'Red Gala Apples', 'Fruits', 3, 'kg', 2500, 7500, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (14, 5, 1, 'Sweet Mangoes', 'Fruits', 2, 'kg', 2200, 4400, NULL, NULL, 'AVAILABLE', 'Ripe and sweet');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (15, 5, 7, 'Ripe Vine Tomatoes', 'Vegetables', 3, 'kg', 1300, 3900, NULL, NULL, 'AVAILABLE', 'Firm for sauces');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (16, 5, 13, 'Fresh Beef Steak', 'Meat', 1.5, 'kg', 6000, 9000, NULL, NULL, 'AVAILABLE', 'Lean cuts');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (17, 5, 10, 'Red Onions', 'Vegetables', 5, 'kg', 1100, 5500, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (18, 6, 13, 'Fresh Beef Steak', 'Meat', 1, 'kg', 6000, 6000, NULL, NULL, 'UNAVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (19, 6, 3, 'Hass Avocados', 'Fruits', 1, 'kg', 1800, 1800, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (20, 6, 1, 'Sweet Mangoes', 'Fruits', 1, 'kg', 2200, 2200, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (21, 6, 11, 'Irish Highland Potatoes', 'Vegetables', 1, 'kg', 900, 900, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (22, 6, 15, 'Minced Beef (Lean)', 'Meat', 1, 'kg', 5200, 5200, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (23, 6, 16, 'Whole Fresh Chicken', 'Meat', 1, 'pieces', 7500, 7500, NULL, NULL, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (24, 6, 4, 'Sweet Ripe Bananas', 'Fruits', 1, 'bunches', 1200, 1200, NULL, NULL, 'UNAVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (25, 7, 13, 'Fresh Beef Steak', 'Meat', 2.5, 'kg', 6000, 15000, 6000, 15000, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (26, 7, 6, 'Golden Pineapple', 'Fruits', 2, 'pieces', 1500, 3000, 1500, 3000, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (27, 7, 2, 'Red Gala Apples', 'Fruits', 1.5, 'kg', 2500, 3750, 2500, 3750, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (28, 7, 15, 'Minced Beef (Lean)', 'Meat', 1, 'kg', 5200, 5200, 5200, 5200, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (29, 8, 11, 'Irish Highland Potatoes', 'Vegetables', 10, 'kg', 900, 9000, 900, 9000, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (30, 9, 1, 'Sweet Mangoes', 'Fruits', 2, 'kg', 2200, 4400, 2200, 4400, 'AVAILABLE', 'Ripe and sweet');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (31, 9, 7, 'Ripe Vine Tomatoes', 'Vegetables', 3, 'kg', 1300, 3900, 1300, 3900, 'AVAILABLE', 'Firm for sauces');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (32, 9, 13, 'Fresh Beef Steak', 'Meat', 1.5, 'kg', 6000, 9000, 6000, 9000, 'AVAILABLE', 'Lean cuts');
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (33, 9, 10, 'Red Onions', 'Vegetables', 5, 'kg', 1100, 5500, 1100, 5500, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (34, 10, 7, 'Ripe Vine Tomatoes', 'Vegetables', 1, 'kg', 1300, 1300, 1300, 1300, 'AVAILABLE', NULL);
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `category_name`, `quantity`, `unit`, `estimated_unit_price`, `estimated_line_total`, `final_unit_price`, `final_line_total`, `availability_status`, `notes`) VALUES (35, 10, 6, 'Golden Pineapple', 'Fruits', 1, 'pieces', 1500, 1500, 1500, 1500, 'AVAILABLE', NULL);

-- Table: agent_purchase_submissions (9 rows)
TRUNCATE TABLE `agent_purchase_submissions`;
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (1, 1, 1, 2, 'Red Gala Apples', 'Fruits', NULL, 2000, 2, 'kg', 'Kimironko Fresh Imports', 'Crisp grade-A red apples', 2500, NULL, 'APPROVED', 1, '2026-12-17 18:05:40', '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (2, 1, 2, 2, 'Ripe Vine Tomatoes', 'Vegetables', NULL, 1000, 3, 'kg', 'Rwamagana Growers Co-op', 'Fresh morning batch', 1300, NULL, 'APPROVED', 1, '2026-12-17 18:05:40', '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (3, 1, 3, 2, 'Fresh Beef Steak', 'Meat', NULL, 4800, 2, 'kg', 'Kigali Prime Butchery', 'Well-trimmed lean cuts', 6000, NULL, 'APPROVED', 1, '2026-12-17 18:05:40', '2026-12-20 18:05:40', '2026-12-20 18:05:40');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (4, 2, 4, 2, 'Sweet Mangoes', 'Fruits', NULL, 1800, 3, 'kg', 'Nyabugogo Fruit Stalls', 'Fresh ripe Kent mangoes', 2250, NULL, 'APPROVED', 1, '2026-12-20 18:30:08', '2026-12-20 18:05:40', '2026-12-20 18:30:08');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (5, 2, 5, 2, 'Hass Avocados', 'Fruits', NULL, 1500, 2, 'kg', 'Huye Highland Farm', 'Firm, creamy avocados', 1875, NULL, 'APPROVED', 1, '2026-12-20 18:30:04', '2026-12-20 18:05:40', '2026-12-20 18:30:04');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (6, 2, 6, 2, 'Chicken Breast Fillet', 'Meat', NULL, 4500, 1.2, 'kg', 'Kigali Poultry Fresh', 'Slightly over 1kg packed chilled', 5625, NULL, 'APPROVED', 1, '2026-12-20 18:29:58', '2026-12-20 18:05:40', '2026-12-20 18:29:58');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (7, 4, NULL, 2, 'Apples', 'Fruits', NULL, 2000, 2, 'kg', 'Kimironko', NULL, 3500, 'Verified', 'APPROVED', 1, '2026-12-20 18:28:29', '2026-12-20 18:06:26', '2026-12-20 18:28:29');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (8, 4, NULL, 2, 'Tomatoes', 'Vegetables', NULL, 1000, 3, 'kg', 'Nyabugogo', NULL, 2000, 'Verified', 'APPROVED', 1, '2026-12-20 18:28:03', '2026-12-20 18:06:26', '2026-12-20 18:28:03');
INSERT INTO `agent_purchase_submissions` (`id`, `order_id`, `order_item_id`, `agent_id`, `product_name`, `category_name`, `image_url`, `actual_purchase_price`, `quantity_purchased`, `unit`, `supplier_name`, `agent_notes`, `final_selling_price`, `admin_review_notes`, `review_status`, `reviewed_by_admin_id`, `reviewed_at`, `created_at`, `updated_at`) VALUES (9, 4, NULL, 2, 'Beef', 'Meat', NULL, 5000, 2, 'kg', 'Butchery', NULL, 6000, 'Verified', 'APPROVED', 1, '2026-12-20 18:06:26', '2026-12-20 18:06:26', '2026-12-20 18:06:26');

-- Table: substitutions (0 rows)
TRUNCATE TABLE `substitutions`;

-- Table: order_status_history (39 rows)
TRUNCATE TABLE `order_status_history`;
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (1, 1, 'ORDER_RECEIVED', 5, 'CUSTOMER', 'Order placed by customer.', '2026-12-16 18:05:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (2, 1, 'DELIVERED', 2, 'AGENT', 'Order delivered safely to Kicukiro.', '2026-12-18 18:05:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (3, 2, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Order placed by customer.', '2026-12-20 12:05:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (4, 2, 'SHOPPING_IN_PROGRESS', 2, 'AGENT', 'Eric accepted the order and submitted purchased items for admin price approval.', '2026-12-20 16:05:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (5, 3, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-20 17:05:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (6, 4, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-20 18:06:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (7, 4, 'SHOPPING_IN_PROGRESS', 2, 'AGENT', 'Agent Eric Ndayisaba accepted the order.', '2026-12-20 18:06:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (8, 4, 'PRICE_CONFIRMED', 1, 'ADMIN', 'Final prices confirmed by admin. Subtotal: 20,900 RWF.', '2026-12-20 18:06:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (9, 4, 'AWAITING_CUSTOMER_CONFIRMATION', 1, 'ADMIN', 'Sent to customer for confirmation. Total incl. delivery: 22,900 RWF.', '2026-12-20 18:06:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (10, 4, 'ORDER_BEING_PREPARED', 4, 'CUSTOMER', 'Customer approved the final order price. Order moved to preparation.', '2026-12-20 18:06:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (11, 2, 'PRICE_CONFIRMED', 1, 'ADMIN', 'Final prices confirmed by admin. Subtotal: 17,250 RWF.', '2026-12-20 18:30:15');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (12, 2, 'AWAITING_CUSTOMER_CONFIRMATION', 1, 'ADMIN', 'Sent to customer for confirmation. Total incl. delivery: 19,250 RWF.', '2026-12-20 18:30:15');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (13, 2, 'READY_FOR_DELIVERY', 2, 'AGENT', 'Status updated to Ready for Delivery.', '2026-12-20 18:46:08');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (14, 2, 'DELIVERED', 2, 'AGENT', 'Status updated to Delivered.', '2026-12-20 18:46:54');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (15, 3, 'SHOPPING_IN_PROGRESS', 2, 'AGENT', 'Agent Eric Ndayisaba accepted the order.', '2026-12-20 18:47:09');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (16, 3, 'DELIVERED', 2, 'AGENT', 'Status updated to Delivered.', '2026-12-20 18:47:39');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (17, 4, 'DELIVERED', 2, 'AGENT', 'Status updated to Delivered.', '2026-12-20 18:48:18');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (18, 5, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-20 18:51:33');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (19, 5, 'CANCELLED', 4, 'CUSTOMER', 'Cancelled by customer from dashboard.', '2026-12-20 18:51:52');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (20, 6, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-20 18:52:44');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (21, 6, 'SHOPPING_IN_PROGRESS', 2, 'AGENT', 'Agent Eric Ndayisaba accepted the order.', '2026-12-20 18:53:23');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (22, 6, 'SHOPPING_IN_PROGRESS', 1, 'ADMIN', 'Assigned to agent Eric Ndayisaba.', '2026-12-20 18:55:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (23, 5, 'CANCELLED', 2, 'AGENT', 'Agent Eric Ndayisaba accepted the order.', '2026-12-20 18:56:38');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (24, 6, 'ORDER_BEING_PREPARED', 2, 'AGENT', 'Status updated to Order Being Prepared.', '2026-12-20 18:56:52');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (25, 6, 'OUT_FOR_DELIVERY', 1, 'ADMIN', 'Admin updated status to Out for Delivery.', '2026-12-20 18:57:37');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (26, 6, 'DELIVERED', 2, 'AGENT', 'Status updated to Delivered.', '2026-12-20 19:00:00');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (27, 7, 'ORDER_RECEIVED', 6, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-26 21:09:06');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (28, 7, 'SHOPPING_IN_PROGRESS', 2, 'AGENT', 'Agent Eric Ndayisaba accepted the order.', '2026-12-26 21:11:24');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (29, 7, 'READY_FOR_DELIVERY', 2, 'AGENT', 'Status updated to Ready for Delivery.', '2026-12-26 21:12:26');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (30, 7, 'OUT_FOR_DELIVERY', 2, 'AGENT', 'Status updated to Out for Delivery.', '2026-12-26 21:15:16');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (31, 7, 'OUT_FOR_DELIVERY', 2, 'AGENT', 'Status updated to Out for Delivery.', '2026-12-26 21:15:20');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (32, 7, 'DELIVERED', 1, 'ADMIN', 'Admin updated status to Delivered.', '2026-12-26 21:19:27');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (33, 8, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-27 09:41:28');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (34, 8, 'CANCELLED', 4, 'CUSTOMER', 'Cancelled by customer from dashboard.', '2026-12-27 09:41:52');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (35, 9, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-27 09:55:38');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (36, 9, 'ORDER_UNDER_REVIEW', 1, 'ADMIN', 'Assigned to agent Eric Ndayisaba.', '2026-12-27 09:59:28');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (37, 9, 'DELIVERED', 1, 'ADMIN', 'Admin updated status to Delivered.', '2026-12-27 10:00:32');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (38, 10, 'ORDER_RECEIVED', 4, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', '2026-12-27 18:21:40');
INSERT INTO `order_status_history` (`id`, `order_id`, `status`, `changed_by_user_id`, `changed_by_role`, `note`, `created_at`) VALUES (39, 10, 'SHOPPING_IN_PROGRESS', 1, 'ADMIN', 'Admin updated status to Shopping in Progress.', '2026-12-27 18:23:21');

-- Table: notifications (73 rows)
TRUNCATE TABLE `notifications`;
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (1, 1, 'Agent Purchase Review Required', 'Eric Ndayisaba submitted 3 purchased items for order #NH00002 awaiting final pricing approval.', 'PURCHASE', '/admin/orders/2', 1, '2026-12-20 18:05:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (2, 1, 'New Order #NH00003 Received', 'John Habimana placed a new order totaling 7,100 RWF. Assign an agent to begin shopping.', 'ORDER', '/admin/orders/3', 1, '2026-12-20 18:05:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (3, 2, 'Order #NH00002 Assigned', 'You have been assigned order #NH00002 for John Habimana.', 'ORDER', '/agent/orders/2', 1, '2026-12-20 18:05:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (4, 4, 'Order #NH00002 Shopping in Progress', 'Our agent is purchasing your fresh items. You will receive final pricing shortly.', 'ORDER', '/customer/orders/2', 1, '2026-12-20 18:05:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (5, 1, 'New Order #NH00004 Received', 'John Habimana placed an order of 3 item(s) totaling 22,500 RWF.', 'ORDER', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (6, 4, 'Order #NH00004 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (7, 4, 'Order #NH00004 Accepted', 'Agent Eric Ndayisaba is now handling your order.', 'ORDER', '/customer/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (8, 1, 'Order #NH00004 Accepted by Agent', 'Eric Ndayisaba accepted order #NH00004.', 'ORDER', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (9, 1, 'Purchase Submitted — #NH00004', 'Eric Ndayisaba logged 2 kg of Apples at 2,000 RWF/kg. Awaiting your price approval.', 'PURCHASE', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (10, 1, 'Purchase Submitted — #NH00004', 'Eric Ndayisaba logged 3 kg of Tomatoes at 1,000 RWF/kg. Awaiting your price approval.', 'PURCHASE', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (11, 1, 'Purchase Submitted — #NH00004', 'Eric Ndayisaba logged 2 kg of Beef at 5,000 RWF/kg. Awaiting your price approval.', 'PURCHASE', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (12, 2, 'Submission Approved: Beef', 'Verified', 'PURCHASE', '/agent/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (13, 2, 'Submission Approved: Tomatoes', 'Verified', 'PURCHASE', '/agent/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (14, 2, 'Submission Approved: Apples', 'Verified', 'PURCHASE', '/agent/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (15, 4, 'Final Price Ready — #NH00004', 'Your final order total is 22,900 RWF (incl. delivery). Please review and confirm before delivery.', 'ORDER', '/customer/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (16, 1, 'Final Price Confirmed — #NH00004', 'John Habimana approved the final total of 22,900 RWF.', 'ORDER', '/admin/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (17, 2, 'Proceed with Order #NH00004', 'Customer confirmed the final price. Please prepare the order for delivery.', 'ORDER', '/agent/orders/4', 1, '2026-12-20 18:06:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (18, 2, 'Submission Approved: Tomatoes', 'Verified', 'PURCHASE', '/agent/orders/4', 1, '2026-12-20 18:28:03');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (19, 2, 'Submission Approved: Apples', 'Verified', 'PURCHASE', '/agent/orders/4', 1, '2026-12-20 18:28:29');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (20, 2, 'Submission Approved: Chicken Breast Fillet', 'Admin marked your submission "Chicken Breast Fillet" as Approved.', 'PURCHASE', '/agent/orders/2', 1, '2026-12-20 18:29:58');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (21, 2, 'Submission Approved: Hass Avocados', 'Admin marked your submission "Hass Avocados" as Approved.', 'PURCHASE', '/agent/orders/2', 1, '2026-12-20 18:30:04');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (22, 2, 'Submission Approved: Sweet Mangoes', 'Admin marked your submission "Sweet Mangoes" as Approved.', 'PURCHASE', '/agent/orders/2', 1, '2026-12-20 18:30:08');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (23, 4, 'Final Price Ready — #NH00002', 'Your final order total is 19,250 RWF (incl. delivery). Please review and confirm before delivery.', 'ORDER', '/customer/orders/2', 1, '2026-12-20 18:30:15');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (24, 4, 'Order #NH00002: Ready for Delivery', 'Your order status is now "Ready for Delivery".', 'ORDER', '/customer/orders/2', 1, '2026-12-20 18:46:08');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (25, 1, 'Order #NH00002: Ready for Delivery', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/2', 1, '2026-12-20 18:46:08');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (26, 4, 'Order #NH00002: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/2', 1, '2026-12-20 18:46:54');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (27, 1, 'Order #NH00002: Delivered', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/2', 1, '2026-12-20 18:46:54');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (28, 4, 'Order #NH00003 Accepted', 'Agent Eric Ndayisaba is now handling your order.', 'ORDER', '/customer/orders/3', 1, '2026-12-20 18:47:09');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (29, 1, 'Order #NH00003 Accepted by Agent', 'Eric Ndayisaba accepted order #NH00003.', 'ORDER', '/admin/orders/3', 1, '2026-12-20 18:47:09');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (30, 4, 'Item Unavailable — #NH00003', '"Fresh Baby Spinach" is currently unavailable. Our team will follow up shortly.', 'SUBSTITUTION', '/customer/orders/3', 1, '2026-12-20 18:47:23');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (31, 4, 'Order #NH00003: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/3', 1, '2026-12-20 18:47:39');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (32, 1, 'Order #NH00003: Delivered', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/3', 1, '2026-12-20 18:47:39');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (33, 4, 'Order #NH00004: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/4', 1, '2026-12-20 18:48:18');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (34, 1, 'Order #NH00004: Delivered', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/4', 1, '2026-12-20 18:48:18');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (35, 1, 'New Order #NH00005 Received', 'John Habimana placed an order of 5 item(s) totaling 32,300 RWF.', 'ORDER', '/admin/orders/5', 1, '2026-12-20 18:51:33');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (36, 4, 'Order #NH00005 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/5', 1, '2026-12-20 18:51:33');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (37, 1, 'Order #NH00005 Cancelled', 'John Habimana cancelled order #NH00005. Reason: Cancelled by customer from dashboard.', 'ORDER', '/admin/orders/5', 1, '2026-12-20 18:51:52');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (38, 1, 'New Order #NH00006 Received', 'John Habimana placed an order of 7 item(s) totaling 26,800 RWF.', 'ORDER', '/admin/orders/6', 1, '2026-12-20 18:52:44');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (39, 4, 'Order #NH00006 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/6', 1, '2026-12-20 18:52:44');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (40, 4, 'Order #NH00006 Accepted', 'Agent Eric Ndayisaba is now handling your order.', 'ORDER', '/customer/orders/6', 1, '2026-12-20 18:53:23');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (41, 1, 'Order #NH00006 Accepted by Agent', 'Eric Ndayisaba accepted order #NH00006.', 'ORDER', '/admin/orders/6', 1, '2026-12-20 18:53:23');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (42, 4, 'Item Unavailable — #NH00006', '"Fresh Beef Steak" is currently unavailable. Our team will follow up shortly.', 'SUBSTITUTION', '/customer/orders/6', 1, '2026-12-20 18:54:34');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (43, 2, 'New Order Assigned: #NH00006', 'Please review and begin shopping for #NH00006.', 'ORDER', '/agent/orders/6', 1, '2026-12-20 18:55:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (44, 4, 'Order #NH00005 Accepted', 'Agent Eric Ndayisaba is now handling your order.', 'ORDER', '/customer/orders/5', 1, '2026-12-20 18:56:38');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (45, 1, 'Order #NH00005 Accepted by Agent', 'Eric Ndayisaba accepted order #NH00005.', 'ORDER', '/admin/orders/5', 1, '2026-12-20 18:56:38');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (46, 4, 'Order #NH00006: Order Being Prepared', 'Your order status is now "Order Being Prepared".', 'ORDER', '/customer/orders/6', 1, '2026-12-20 18:56:52');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (47, 1, 'Order #NH00006: Order Being Prepared', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/6', 1, '2026-12-20 18:56:52');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (48, 4, 'Order #NH00006: Out for Delivery', 'Your order status is now "Out for Delivery".', 'ORDER', '/customer/orders/6', 1, '2026-12-20 18:57:37');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (49, 4, 'Item Unavailable — #NH00006', '"Sweet Ripe Bananas" is currently unavailable. Our team will follow up shortly.', 'SUBSTITUTION', '/customer/orders/6', 1, '2026-12-20 18:58:54');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (50, 4, 'Order #NH00006: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/6', 1, '2026-12-20 19:00:00');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (51, 1, 'Order #NH00006: Delivered', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/6', 1, '2026-12-20 19:00:00');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (52, 1, 'New Order #NH00007 Received', 'Lili placed an order of 4 item(s) totaling 28,950 RWF.', 'ORDER', '/admin/orders/7', 1, '2026-12-26 21:09:06');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (53, 6, 'Order #NH00007 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:09:06');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (54, 6, 'Order #NH00007 Accepted', 'Agent Eric Ndayisaba is now handling your order.', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:11:24');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (55, 1, 'Order #NH00007 Accepted by Agent', 'Eric Ndayisaba accepted order #NH00007.', 'ORDER', '/admin/orders/7', 1, '2026-12-26 21:11:24');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (56, 6, 'Order #NH00007: Ready for Delivery', 'Your order status is now "Ready for Delivery".', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:12:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (57, 1, 'Order #NH00007: Ready for Delivery', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/7', 1, '2026-12-26 21:12:26');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (58, 1, 'Agent Note on #NH00007', 'Eric Ndayisaba: talk to ntwaza for delivery', 'NOTE', '/admin/orders/7', 1, '2026-12-26 21:13:49');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (59, 6, 'Order #NH00007: Out for Delivery', 'Your order status is now "Out for Delivery".', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:15:16');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (60, 1, 'Order #NH00007: Out for Delivery', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/7', 1, '2026-12-26 21:15:16');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (61, 6, 'Order #NH00007: Out for Delivery', 'Your order status is now "Out for Delivery".', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:15:20');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (62, 1, 'Order #NH00007: Out for Delivery', 'Updated by agent Eric Ndayisaba.', 'ORDER', '/admin/orders/7', 1, '2026-12-26 21:15:20');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (63, 6, 'Order #NH00007: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/7', 1, '2026-12-26 21:19:27');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (64, 1, 'New Order #NH00008 Received', 'John Habimana placed an order of 1 item(s) totaling 11,000 RWF.', 'ORDER', '/admin/orders/8', 1, '2026-12-27 09:41:28');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (65, 4, 'Order #NH00008 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/8', 1, '2026-12-27 09:41:28');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (66, 1, 'Order #NH00008 Cancelled', 'John Habimana cancelled order #NH00008. Reason: Cancelled by customer from dashboard.', 'ORDER', '/admin/orders/8', 1, '2026-12-27 09:41:52');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (67, 1, 'New Order #NH00009 Received', 'John Habimana placed an order of 4 item(s) totaling 24,800 RWF.', 'ORDER', '/admin/orders/9', 1, '2026-12-27 09:55:38');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (68, 4, 'Order #NH00009 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/9', 1, '2026-12-27 09:55:38');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (69, 2, 'New Order Assigned: #NH00009', 'Please review and begin shopping for #NH00009.', 'ORDER', '/agent/orders/9', 0, '2026-12-27 09:59:28');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (70, 4, 'Order #NH00009: Delivered', 'Your order status is now "Delivered".', 'ORDER', '/customer/orders/9', 0, '2026-12-27 10:00:32');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (71, 1, 'New Order #NH00010 Received', 'John Habimana placed an order of 2 item(s) totaling 4,800 RWF.', 'ORDER', '/admin/orders/10', 1, '2026-12-27 18:21:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (72, 4, 'Order #NH00010 Confirmed', 'Your order has been received successfully. Please wait while our team prepares your order.', 'ORDER', '/customer/orders/10', 0, '2026-12-27 18:21:40');
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at`) VALUES (73, 4, 'Order #NH00010: Shopping in Progress', 'Your order status is now "Shopping in Progress".', 'ORDER', '/customer/orders/10', 0, '2026-12-27 18:23:21');

-- Table: whatsapp_logs (24 rows)
TRUNCATE TABLE `whatsapp_logs`;
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (1, 3, '+250788000000', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00003\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\n\nRequested Products:\n- Fresh Baby Spinach – 2 bunches\n- Highland Carrots – 1.5 kg\n- Valencia Oranges – 1 kg\n\nEstimated Total: 7,100 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API credentials not configured — logged locally.', '2026-12-20 18:05:40');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (2, 4, '+250788000000', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00004\n\nCustomer: John Habimana\nPhone: +250788999999\nDelivery Address: KG 99 Test Street, Kigali\nOrder Date & Time: 20 Dec 2026, 18:06\n\nRequested Products:\n- Apples – 2 kg\n- Tomatoes – 3 kg\n- Beef – 2 kg\n\nEstimated Total: 22,500 RWF\nInstructions: Smoke test order\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:06:26');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (3, 4, '+250788999999', 'STATUS_AWAITING_CUSTOMER_CONFIRMATION', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00004\nNew Status: Awaiting Customer Confirmation\nFinal Total (incl. delivery): 22,900 RWF\nPlease log in to review and confirm your final order price before delivery.\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:06:26');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (4, 2, '+250788300004', 'STATUS_AWAITING_CUSTOMER_CONFIRMATION', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00002\nNew Status: Awaiting Customer Confirmation\nFinal Total (incl. delivery): 19,250 RWF\nPlease log in to review and confirm your final order price before delivery.\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:30:15');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (5, 2, '+250788300004', 'STATUS_READY_FOR_DELIVERY', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00002\nNew Status: Ready for Delivery\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:46:08');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (6, 2, '+250788300004', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00002\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:46:54');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (7, 3, '+250788300004', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00003\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:47:39');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (8, 4, '+250788999999', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00004\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:48:18');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (9, 5, '+250788000000', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00005\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\nOrder Date & Time: 20 Dec 2026, 18:51\n\nRequested Products:\n- Red Gala Apples – 3 kg\n- Sweet Mangoes – 2 kg\n- Ripe Vine Tomatoes – 3 kg\n- Fresh Beef Steak – 1.5 kg\n- Red Onions – 5 kg\n\nEstimated Total: 32,300 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:51:33');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (10, 5, '+250788300004', 'STATUS_CANCELLED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00005\nNew Status: Cancelled\nNote: Cancelled by customer from dashboard.\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:51:52');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (11, 6, '+250788000000', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00006\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\nOrder Date & Time: 20 Dec 2026, 18:52\n\nRequested Products:\n- Fresh Beef Steak – 1 kg\n- Hass Avocados – 1 kg\n- Sweet Mangoes – 1 kg\n- Irish Highland Potatoes – 1 kg\n- Minced Beef (Lean) – 1 kg\n- Whole Fresh Chicken – 1 pieces\n- Sweet Ripe Bananas – 1 bunches\n\nEstimated Total: 26,800 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:52:44');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (12, 6, '+250788300004', 'STATUS_OUT_FOR_DELIVERY', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00006\nNew Status: Out for Delivery\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 18:57:37');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (13, 6, '+250788300004', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00006\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-20 19:00:00');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (14, 7, '+250788826616', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00007\n\nCustomer: Lili\nPhone: +25078383738\nDelivery Address: Nyamirambo\nOrder Date & Time: 26 Dec 2026, 21:09\n\nRequested Products:\n- Fresh Beef Steak – 2.5 kg\n- Golden Pineapple – 2 pieces\n- Red Gala Apples – 1.5 kg\n- Minced Beef (Lean) – 1 kg\n\nEstimated Total: 28,950 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-26 21:09:06');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (15, 7, '+25078383738', 'STATUS_READY_FOR_DELIVERY', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00007\nNew Status: Ready for Delivery\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-26 21:12:26');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (16, 7, '+25078383738', 'STATUS_OUT_FOR_DELIVERY', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00007\nNew Status: Out for Delivery\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-26 21:15:16');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (17, 7, '+25078383738', 'STATUS_OUT_FOR_DELIVERY', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00007\nNew Status: Out for Delivery\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-26 21:15:20');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (18, 7, '+25078383738', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00007\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-26 21:19:27');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (19, 8, '+250788826615', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00008\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\nOrder Date & Time: 27 Dec 2026, 09:41\n\nRequested Products:\n- Irish Highland Potatoes – 10 kg\n\nEstimated Total: 11,000 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 09:41:28');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (20, 8, '+250788300004', 'STATUS_CANCELLED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00008\nNew Status: Cancelled\nNote: Cancelled by customer from dashboard.\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 09:41:52');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (21, 9, '+250788826615', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00009\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\nOrder Date & Time: 27 Dec 2026, 09:55\n\nRequested Products:\n- Sweet Mangoes – 2 kg\n- Ripe Vine Tomatoes – 3 kg\n- Fresh Beef Steak – 1.5 kg\n- Red Onions – 5 kg\n\nEstimated Total: 24,800 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 09:55:38');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (22, 9, '+250788300004', 'STATUS_DELIVERED', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00009\nNew Status: Delivered\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 10:00:32');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (23, 10, '+250788826615', 'NEW_ORDER', 'NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00010\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\nOrder Date & Time: 27 Dec 2026, 18:21\n\nRequested Products:\n- Ripe Vine Tomatoes – 1 kg\n- Golden Pineapple – 1 pieces\n\nEstimated Total: 4,800 RWF\n\nPlease log in to the admin dashboard to review this order.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 18:21:40');
INSERT INTO `whatsapp_logs` (`id`, `order_id`, `recipient_phone`, `event_type`, `message_body`, `delivery_status`, `provider_response`, `created_at`) VALUES (24, 10, '+250788300004', 'STATUS_SHOPPING_IN_PROGRESS', 'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE\n\nOrder Number: #NH00010\nNew Status: Shopping in Progress\n\nThank you for shopping with Newhighland Service & Trading.', 'SIMULATED', 'WhatsApp Cloud API disabled/not configured — saved to notification log.', '2026-12-27 18:23:21');

-- Table: activity_logs (52 rows)
TRUNCATE TABLE `activity_logs`;
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (1, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 3, 'Placed order #NH00003 (7,100 RWF estimated)', '2026-12-20 18:05:40');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (2, 2, 'AGENT', 'PURCHASE_SUBMITTED', 'ORDER', 2, 'Submitted 3 purchased items for order #NH00002 for admin review', '2026-12-20 18:05:40');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (3, 1, 'ADMIN', 'PRICES_APPROVED', 'ORDER', 1, 'Approved final prices for order #NH00001 (Gross profit: 4,300 RWF)', '2026-12-20 18:05:40');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (4, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 4, 'Placed order #NH00004 (22,500 RWF estimated)', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (5, 2, 'AGENT', 'ORDER_ACCEPTED', 'ORDER', 4, 'Accepted order #NH00004', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (6, 2, 'AGENT', 'PURCHASE_SUBMITTED', 'SUBMISSION', 7, 'Submitted purchase for #NH00004: Apples (2 kg @ 2,000 RWF)', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (7, 2, 'AGENT', 'PURCHASE_SUBMITTED', 'SUBMISSION', 8, 'Submitted purchase for #NH00004: Tomatoes (3 kg @ 1,000 RWF)', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (8, 2, 'AGENT', 'PURCHASE_SUBMITTED', 'SUBMISSION', 9, 'Submitted purchase for #NH00004: Beef (2 kg @ 5,000 RWF)', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (9, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 9, 'Approved "Beef" at 6,000 RWF/kg', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (10, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 8, 'Approved "Tomatoes" at 1,300 RWF/kg', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (11, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 7, 'Approved "Apples" at 2,500 RWF/kg', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (12, 1, 'ADMIN', 'PRICES_PUBLISHED', 'ORDER', 4, 'Published final prices for #NH00004 (22,900 RWF, profit 3,900 RWF)', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (13, 4, 'CUSTOMER', 'PRICE_CONFIRMED_BY_CUSTOMER', 'ORDER', 4, 'Customer confirmed final price for #NH00004', '2026-12-20 18:06:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (14, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 8, 'Approved "Tomatoes" at 2,000 RWF/kg', '2026-12-20 18:28:03');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (15, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 7, 'Approved "Apples" at 3,500 RWF/kg', '2026-12-20 18:28:29');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (16, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 6, 'Approved "Chicken Breast Fillet" at 5,625 RWF/kg', '2026-12-20 18:29:58');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (17, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 5, 'Approved "Hass Avocados" at 1,875 RWF/kg', '2026-12-20 18:30:04');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (18, 1, 'ADMIN', 'SUBMISSION_APPROVED', 'SUBMISSION', 4, 'Approved "Sweet Mangoes" at 2,250 RWF/kg', '2026-12-20 18:30:08');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (19, 1, 'ADMIN', 'PRICES_PUBLISHED', 'ORDER', 2, 'Published final prices for #NH00002 (19,250 RWF, profit 3,450 RWF)', '2026-12-20 18:30:15');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (20, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 2, 'Updated #NH00002 to Ready for Delivery', '2026-12-20 18:46:08');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (21, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 2, 'Updated #NH00002 to Delivered', '2026-12-20 18:46:54');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (22, 2, 'AGENT', 'ORDER_ACCEPTED', 'ORDER', 3, 'Accepted order #NH00003', '2026-12-20 18:47:09');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (23, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 3, 'Updated #NH00003 to Delivered', '2026-12-20 18:47:39');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (24, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 4, 'Updated #NH00004 to Delivered', '2026-12-20 18:48:18');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (25, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 5, 'Placed order #NH00005 (32,300 RWF estimated)', '2026-12-20 18:51:33');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (26, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 6, 'Placed order #NH00006 (26,800 RWF estimated)', '2026-12-20 18:52:44');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (27, 2, 'AGENT', 'ORDER_ACCEPTED', 'ORDER', 6, 'Accepted order #NH00006', '2026-12-20 18:53:23');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (28, 1, 'ADMIN', 'ORDER_ASSIGNED', 'ORDER', 6, 'Assigned #NH00006 to agent Eric Ndayisaba', '2026-12-20 18:55:40');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (29, 2, 'AGENT', 'ORDER_ACCEPTED', 'ORDER', 5, 'Accepted order #NH00005', '2026-12-20 18:56:38');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (30, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 6, 'Updated #NH00006 to Order Being Prepared', '2026-12-20 18:56:52');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (31, 1, 'ADMIN', 'ORDER_UPDATED', 'ORDER', 6, 'Updated order #NH00006 (status: Out for Delivery)', '2026-12-20 18:57:37');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (32, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 6, 'Updated #NH00006 to Delivered', '2026-12-20 19:00:00');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (33, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 16, 'Updated product: Whole Fresh Chicken', '2026-12-25 14:58:38');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (34, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 11, 'Updated product: Irish Highland Potatoes', '2026-12-26 20:38:31');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (35, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 9, 'Updated product: Highland Carrots', '2026-12-26 20:38:49');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (36, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 5, 'Updated product: Valencia Oranges', '2026-12-26 20:38:58');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (37, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 6, 'Updated product: Golden Pineapple', '2026-12-26 20:39:11');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (38, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 16, 'Updated product: Whole Fresh Chicken', '2026-12-26 20:42:33');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (39, 1, 'ADMIN', 'PRODUCT_UPDATED', 'PRODUCT', 10, 'Updated product: Red Onions', '2026-12-26 20:42:47');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (40, 6, 'CUSTOMER', 'USER_REGISTERED', 'USER', 6, 'New customer registered: Lili', '2026-12-26 21:07:42');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (41, 6, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 7, 'Placed order #NH00007 (28,950 RWF estimated)', '2026-12-26 21:09:06');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (42, 2, 'AGENT', 'ORDER_ACCEPTED', 'ORDER', 7, 'Accepted order #NH00007', '2026-12-26 21:11:24');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (43, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 7, 'Updated #NH00007 to Ready for Delivery', '2026-12-26 21:12:26');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (44, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 7, 'Updated #NH00007 to Out for Delivery', '2026-12-26 21:15:16');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (45, 2, 'AGENT', 'STATUS_UPDATED', 'ORDER', 7, 'Updated #NH00007 to Out for Delivery', '2026-12-26 21:15:20');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (46, 1, 'ADMIN', 'ORDER_UPDATED', 'ORDER', 7, 'Updated order #NH00007 (status: Delivered)', '2026-12-26 21:19:27');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (47, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 8, 'Placed order #NH00008 (11,000 RWF estimated)', '2026-12-27 09:41:28');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (48, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 9, 'Placed order #NH00009 (24,800 RWF estimated)', '2026-12-27 09:55:38');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (49, 1, 'ADMIN', 'ORDER_ASSIGNED', 'ORDER', 9, 'Assigned #NH00009 to agent Eric Ndayisaba', '2026-12-27 09:59:28');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (50, 1, 'ADMIN', 'ORDER_UPDATED', 'ORDER', 9, 'Updated order #NH00009 (status: Delivered)', '2026-12-27 10:00:32');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (51, 4, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', 10, 'Placed order #NH00010 (4,800 RWF estimated)', '2026-12-27 18:21:40');
INSERT INTO `activity_logs` (`id`, `user_id`, `role`, `action`, `entity_type`, `entity_id`, `description`, `created_at`) VALUES (52, 1, 'ADMIN', 'ORDER_UPDATED', 'ORDER', 10, 'Updated order #NH00010 (status: Shopping in Progress)', '2026-12-27 18:23:21');

-- Table: contact_messages (0 rows)
TRUNCATE TABLE `contact_messages`;

SET FOREIGN_KEY_CHECKS = 1;
