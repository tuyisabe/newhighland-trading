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

-- 3b. Product Likes / Favorites
CREATE TABLE IF NOT EXISTS product_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_product_like (user_id, product_id),
  CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_likes_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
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
