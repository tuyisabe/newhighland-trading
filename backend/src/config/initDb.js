const bcrypt = require('bcryptjs');
const db = require('./db');
const env = require('./env');

const SQLITE_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('ADMIN','AGENT','CUSTOMER')),
  address TEXT DEFAULT NULL,
  avatar_url TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  permissions_json TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT DEFAULT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT DEFAULT NULL,
  estimated_price REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'kg',
  stock_status TEXT NOT NULL DEFAULT 'IN_STOCK' CHECK (stock_status IN ('IN_STOCK','LOW_STOCK','OUT_OF_STOCK')),
  is_available INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS product_likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shopping_lists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shopping_list_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  list_id INTEGER NOT NULL,
  product_id INTEGER DEFAULT NULL,
  custom_name TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'kg',
  notes TEXT DEFAULT NULL,
  FOREIGN KEY (list_id) REFERENCES shopping_lists(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_ref TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL,
  assigned_agent_id INTEGER DEFAULT NULL,
  status TEXT NOT NULL DEFAULT 'ORDER_RECEIVED',
  delivery_address TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  special_instructions TEXT DEFAULT NULL,
  agent_notes TEXT DEFAULT NULL,
  admin_notes TEXT DEFAULT NULL,
  estimated_subtotal REAL NOT NULL DEFAULT 0,
  delivery_fee REAL NOT NULL DEFAULT 2000,
  estimated_total REAL NOT NULL DEFAULT 0,
  actual_purchase_cost REAL NOT NULL DEFAULT 0,
  final_subtotal REAL NOT NULL DEFAULT 0,
  final_total REAL NOT NULL DEFAULT 0,
  gross_profit REAL NOT NULL DEFAULT 0,
  customer_confirmed_at TEXT DEFAULT NULL,
  prices_approved_at TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (assigned_agent_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER DEFAULT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT DEFAULT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'kg',
  estimated_unit_price REAL NOT NULL DEFAULT 0,
  estimated_line_total REAL NOT NULL DEFAULT 0,
  final_unit_price REAL DEFAULT NULL,
  final_line_total REAL DEFAULT NULL,
  availability_status TEXT NOT NULL DEFAULT 'AVAILABLE',
  notes TEXT DEFAULT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS agent_purchase_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  order_item_id INTEGER DEFAULT NULL,
  agent_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  image_url TEXT DEFAULT NULL,
  actual_purchase_price REAL NOT NULL,
  quantity_purchased REAL NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  supplier_name TEXT DEFAULT NULL,
  agent_notes TEXT DEFAULT NULL,
  final_selling_price REAL DEFAULT NULL,
  admin_review_notes TEXT DEFAULT NULL,
  review_status TEXT NOT NULL DEFAULT 'PENDING_ADMIN_REVIEW',
  reviewed_by_admin_id INTEGER DEFAULT NULL,
  reviewed_at TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE SET NULL,
  FOREIGN KEY (agent_id) REFERENCES users(id),
  FOREIGN KEY (reviewed_by_admin_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS substitutions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  order_item_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  original_product_name TEXT NOT NULL,
  suggested_product_name TEXT NOT NULL,
  suggested_quantity REAL NOT NULL,
  suggested_unit TEXT NOT NULL,
  estimated_price REAL NOT NULL DEFAULT 0,
  reason TEXT DEFAULT NULL,
  customer_status TEXT NOT NULL DEFAULT 'PENDING',
  customer_response_note TEXT DEFAULT NULL,
  responded_at TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
  FOREIGN KEY (agent_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  changed_by_user_id INTEGER DEFAULT NULL,
  changed_by_role TEXT DEFAULT NULL,
  note TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'ORDER',
  link TEXT DEFAULT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER DEFAULT NULL,
  recipient_phone TEXT NOT NULL,
  event_type TEXT NOT NULL,
  message_body TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'SIMULATED',
  provider_response TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT NULL,
  role TEXT DEFAULT NULL,
  action TEXT NOT NULL,
  entity_type TEXT DEFAULT NULL,
  entity_id INTEGER DEFAULT NULL,
  description TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);
`;

async function seedIfEmpty() {
  const existingUsers = await db.queryOne('SELECT COUNT(*) AS cnt FROM users');
  if (existingUsers && Number(existingUsers.cnt) > 0) {
    return;
  }

  console.log('[DB] Seeding initial Newhighland Service & Trading data...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const agentHash = await bcrypt.hash('Agent@123', 10);
  const customerHash = await bcrypt.hash('Customer@123', 10);

  // Settings
  await db.execute(
    'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)',
    ['delivery_fee', String(env.DEFAULT_DELIVERY_FEE)]
  );
  await db.execute(
    'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)',
    ['admin_whatsapp', env.ADMIN_WHATSAPP_NUMBER]
  );

  // Users
  const adminRes = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
     VALUES (?, ?, ?, ?, 'ADMIN', ?, 1)`,
    ['Grace Mukamana', 'admin@newhighland.rw', '+250788100001', adminHash, 'KG 7 Ave, Kimihurura, Kigali']
  );
  const agent1Res = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
     VALUES (?, ?, ?, ?, 'AGENT', ?, 1)`,
    ['Eric Ndayisaba', 'agent@newhighland.rw', '+250788200002', agentHash, 'Nyabugogo Market Hub, Kigali']
  );
  const agent2Res = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
     VALUES (?, ?, ?, ?, 'AGENT', ?, 1)`,
    ['Diane Uwimana', 'diane.agent@newhighland.rw', '+250788200003', agentHash, 'Kimironko Market Hub, Kigali']
  );
  const cust1Res = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
     VALUES (?, ?, ?, ?, 'CUSTOMER', ?, 1)`,
    ['John Habimana', 'customer@newhighland.rw', '+250788300004', customerHash, 'KG 15 Ave, Kacyiru, Kigali']
  );
  const cust2Res = await db.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
     VALUES (?, ?, ?, ?, 'CUSTOMER', ?, 1)`,
    ['Marie Claire Ingabire', 'marie@example.rw', '+250788300005', customerHash, 'KK 19 Ave, Kicukiro, Kigali']
  );

  // Categories
  const catFruits = await db.execute(
    'INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)',
    ['Fruits', 'fruits', 'Sun-ripened tropical and orchard fruits hand-picked daily for peak sweetness.', '/images/cat-fruits.jpg', 1]
  );
  const catVeg = await db.execute(
    'INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)',
    ['Vegetables', 'vegetables', 'Crisp highland vegetables sourced directly from trusted local farms every morning.', '/images/cat-vegetables.jpg', 2]
  );
  const catMeat = await db.execute(
    'INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)',
    ['Meat', 'meat', 'Hygienically butchered, fresh premium beef, poultry, and cuts delivered chilled.', '/images/cat-meat.jpg', 3]
  );

  // Products
  const products = [
    [catFruits.insertId, 'Sweet Mangoes', 'sweet-mangoes', 'Juicy, fiber-free golden mangoes bursting with tropical sweetness. Ideal for smoothies, desserts, or fresh slicing.', '/images/prod-mangoes.jpg', 2200, 'kg', 'IN_STOCK', 1, 1],
    [catFruits.insertId, 'Red Gala Apples', 'red-gala-apples', 'Crisp, aromatic red apples carefully selected for freshness, crunch, and balanced sweetness.', '/images/prod-apples.jpg', 2500, 'kg', 'IN_STOCK', 1, 1],
    [catFruits.insertId, 'Hass Avocados', 'hass-avocados', 'Creamy, rich highland Hass avocados ripened to perfection for toast, salads, and guacamole.', '/images/prod-avocados.jpg', 1800, 'kg', 'IN_STOCK', 1, 1],
    [catFruits.insertId, 'Sweet Ripe Bananas', 'sweet-ripe-bananas', 'Naturally sweet yellow bananas harvested fresh in tidy bunches for everyday energy.', '/images/prod-bananas.jpg', 1200, 'bunches', 'IN_STOCK', 1, 0],
    [catFruits.insertId, 'Valencia Oranges', 'valencia-oranges', 'Vibrant, juice-packed oranges loaded with vitamin C and bright citrus flavor.', '/images/prod-oranges.jpg', 2000, 'kg', 'IN_STOCK', 1, 0],
    [catFruits.insertId, 'Golden Pineapple', 'golden-pineapple', 'Whole farm-fresh golden pineapple with fragrant aroma and sweet, tangy golden flesh.', '/images/prod-pineapple.jpg', 1500, 'pieces', 'IN_STOCK', 1, 0],

    [catVeg.insertId, 'Ripe Vine Tomatoes', 'ripe-vine-tomatoes', 'Plump, ruby-red tomatoes with rich flavor for stews, sauces, and fresh salads.', '/images/prod-tomatoes.jpg', 1300, 'kg', 'IN_STOCK', 1, 1],
    [catVeg.insertId, 'Fresh Baby Spinach', 'fresh-baby-spinach', 'Tender, dark-green organic spinach bunches washed and packed crisp from the morning harvest.', '/images/prod-spinach.jpg', 800, 'bunches', 'IN_STOCK', 1, 1],
    [catVeg.insertId, 'Highland Carrots', 'highland-carrots', 'Crunchy, naturally sweet orange carrots harvested fresh with vibrant green tops.', '/images/prod-carrots.jpg', 1000, 'kg', 'IN_STOCK', 1, 0],
    [catVeg.insertId, 'Red Onions', 'red-onions', 'Firm, aromatic red onions with layered sweetness and crisp texture for everyday cooking.', '/images/prod-onions.jpg', 1100, 'kg', 'IN_STOCK', 1, 0],
    [catVeg.insertId, 'Irish Highland Potatoes', 'irish-highland-potatoes', 'Clean, versatile Musanze highland potatoes ideal for roasting, boiling, mashing, or fries.', '/images/prod-potatoes.jpg', 900, 'kg', 'IN_STOCK', 1, 0],
    [catVeg.insertId, 'Mixed Bell Peppers', 'mixed-bell-peppers', 'Vibrant trio of crisp red, yellow, and green sweet bell peppers for stir-fries and salads.', '/images/prod-peppers.jpg', 2200, 'kg', 'LOW_STOCK', 1, 1],

    [catMeat.insertId, 'Fresh Beef Steak', 'fresh-beef-steak', 'Prime, lean marbled beef cut fresh to order by certified butchers and delivered chilled.', '/images/prod-beef.jpg', 6000, 'kg', 'IN_STOCK', 1, 1],
    [catMeat.insertId, 'Chicken Breast Fillet', 'chicken-breast-fillet', 'Skinless, boneless fresh chicken breasts prepared hygienically for grilling and meal prep.', '/images/prod-chicken.jpg', 5500, 'kg', 'IN_STOCK', 1, 1],
    [catMeat.insertId, 'Minced Beef (Lean)', 'minced-beef-lean', 'Freshly ground lean beef ideal for burgers, pasta sauces, and family recipes.', '/images/prod-beef.jpg', 5200, 'kg', 'IN_STOCK', 1, 0],
    [catMeat.insertId, 'Whole Fresh Chicken', 'whole-fresh-chicken', 'Farm-raised whole cleaned chicken, fresh and ready for roasting or slow cooking.', '/images/prod-chicken.jpg', 7500, 'pieces', 'IN_STOCK', 1, 0],
  ];

  const productIds = {};
  for (const p of products) {
    const res = await db.execute(
      `INSERT INTO products (category_id, name, slug, description, image_url, estimated_price, unit, stock_status, is_available, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p
    );
    productIds[p[2]] = res.insertId;
  }

  // Sample Order 1: Completed delivered order (drives revenue & profit charts)
  const o1 = await db.execute(
    `INSERT INTO orders (
      order_ref, customer_id, assigned_agent_id, status, delivery_address, customer_phone,
      special_instructions, estimated_subtotal, delivery_fee, estimated_total,
      actual_purchase_cost, final_subtotal, final_total, gross_profit,
      prices_approved_at, customer_confirmed_at, created_at
    ) VALUES (?, ?, ?, 'DELIVERED', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','-3 days'), datetime('now','-3 days'), datetime('now','-4 days'))`,
    [
      '#NH00001', cust2Res.insertId, agent1Res.insertId,
      'KK 19 Ave, Kicukiro, Kigali', '+250788300005',
      'Please select ripe mangoes ready to eat this week.',
      20200, 2000, 22200,
      16600, 20900, 22900, 4300,
    ]
  );
  const o1i1 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total, final_unit_price, final_line_total)
     VALUES (?, ?, 'Red Gala Apples', 'Fruits', 2, 'kg', 2500, 5000, 2500, 5000)`,
    [o1.insertId, productIds['red-gala-apples']]
  );
  const o1i2 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total, final_unit_price, final_line_total)
     VALUES (?, ?, 'Ripe Vine Tomatoes', 'Vegetables', 3, 'kg', 1300, 3900, 1300, 3900)`,
    [o1.insertId, productIds['ripe-vine-tomatoes']]
  );
  const o1i3 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total, final_unit_price, final_line_total)
     VALUES (?, ?, 'Fresh Beef Steak', 'Meat', 2, 'kg', 6000, 12000, 6000, 12000)`,
    [o1.insertId, productIds['fresh-beef-steak']]
  );

  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, final_selling_price, review_status, reviewed_by_admin_id, reviewed_at)
     VALUES (?, ?, ?, 'Red Gala Apples', 'Fruits', 2000, 2, 'kg', 'Kimironko Fresh Imports', 'Crisp grade-A red apples', 2500, 'APPROVED', ?, datetime('now','-3 days'))`,
    [o1.insertId, o1i1.insertId, agent1Res.insertId, adminRes.insertId]
  );
  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, final_selling_price, review_status, reviewed_by_admin_id, reviewed_at)
     VALUES (?, ?, ?, 'Ripe Vine Tomatoes', 'Vegetables', 1000, 3, 'kg', 'Rwamagana Growers Co-op', 'Fresh morning batch', 1300, 'APPROVED', ?, datetime('now','-3 days'))`,
    [o1.insertId, o1i2.insertId, agent1Res.insertId, adminRes.insertId]
  );
  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, final_selling_price, review_status, reviewed_by_admin_id, reviewed_at)
     VALUES (?, ?, ?, 'Fresh Beef Steak', 'Meat', 4800, 2, 'kg', 'Kigali Prime Butchery', 'Well-trimmed lean cuts', 6000, 'APPROVED', ?, datetime('now','-3 days'))`,
    [o1.insertId, o1i3.insertId, agent1Res.insertId, adminRes.insertId]
  );
  await db.execute(
    `INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note, created_at)
     VALUES (?, 'ORDER_RECEIVED', ?, 'CUSTOMER', 'Order placed by customer.', datetime('now','-4 days'))`,
    [o1.insertId, cust2Res.insertId]
  );
  await db.execute(
    `INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note, created_at)
     VALUES (?, 'DELIVERED', ?, 'AGENT', 'Order delivered safely to Kicukiro.', datetime('now','-2 days'))`,
    [o1.insertId, agent1Res.insertId]
  );

  // Sample Order 2: Active order with PENDING_ADMIN_REVIEW agent submissions (ready to demo approval & pricing!)
  const o2 = await db.execute(
    `INSERT INTO orders (
      order_ref, customer_id, assigned_agent_id, status, delivery_address, customer_phone,
      special_instructions, estimated_subtotal, delivery_fee, estimated_total,
      actual_purchase_cost, final_subtotal, final_total, gross_profit, created_at
    ) VALUES (?, ?, ?, 'SHOPPING_IN_PROGRESS', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','-6 hours'))`,
    [
      '#NH00002', cust1Res.insertId, agent1Res.insertId,
      'KG 15 Ave, Kacyiru, Kigali', '+250788300004',
      'Call when outside the blue gate. Firm avocados please.',
      16600, 2000, 18600,
      13800, 0, 0, 0,
    ]
  );
  const o2i1 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Sweet Mangoes', 'Fruits', 3, 'kg', 2200, 6600)`,
    [o2.insertId, productIds['sweet-mangoes']]
  );
  const o2i2 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Hass Avocados', 'Fruits', 2, 'kg', 1800, 3600)`,
    [o2.insertId, productIds['hass-avocados']]
  );
  const o2i3 = await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Chicken Breast Fillet', 'Meat', 1, 'kg', 5500, 5500)`,
    [o2.insertId, productIds['chicken-breast-fillet']]
  );
  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, review_status)
     VALUES (?, ?, ?, 'Sweet Mangoes', 'Fruits', 1800, 3, 'kg', 'Nyabugogo Fruit Stalls', 'Fresh ripe Kent mangoes', 'PENDING_ADMIN_REVIEW')`,
    [o2.insertId, o2i1.insertId, agent1Res.insertId]
  );
  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, review_status)
     VALUES (?, ?, ?, 'Hass Avocados', 'Fruits', 1500, 2, 'kg', 'Huye Highland Farm', 'Firm, creamy avocados', 'PENDING_ADMIN_REVIEW')`,
    [o2.insertId, o2i2.insertId, agent1Res.insertId]
  );
  await db.execute(
    `INSERT INTO agent_purchase_submissions (order_id, order_item_id, agent_id, product_name, category_name, actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, review_status)
     VALUES (?, ?, ?, 'Chicken Breast Fillet', 'Meat', 4500, 1.2, 'kg', 'Kigali Poultry Fresh', 'Slightly over 1kg packed chilled', 'PENDING_ADMIN_REVIEW')`,
    [o2.insertId, o2i3.insertId, agent1Res.insertId]
  );
  await db.execute(
    `INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note, created_at)
     VALUES (?, 'ORDER_RECEIVED', ?, 'CUSTOMER', 'Order placed by customer.', datetime('now','-6 hours'))`,
    [o2.insertId, cust1Res.insertId]
  );
  await db.execute(
    `INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note, created_at)
     VALUES (?, 'SHOPPING_IN_PROGRESS', ?, 'AGENT', 'Eric accepted the order and submitted purchased items for admin price approval.', datetime('now','-2 hours'))`,
    [o2.insertId, agent1Res.insertId]
  );

  // Sample Order 3: Fresh unassigned order awaiting Admin assignment
  const o3 = await db.execute(
    `INSERT INTO orders (
      order_ref, customer_id, status, delivery_address, customer_phone,
      special_instructions, estimated_subtotal, delivery_fee, estimated_total, created_at
    ) VALUES (?, ?, 'ORDER_RECEIVED', ?, ?, ?, ?, ?, ?, datetime('now','-1 hours'))`,
    [
      '#NH00003', cust1Res.insertId,
      'KG 15 Ave, Kacyiru, Kigali', '+250788300004',
      'Pack leafy spinach separately so it stays crisp.',
      5100, 2000, 7100,
    ]
  );
  await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Fresh Baby Spinach', 'Vegetables', 2, 'bunches', 800, 1600)`,
    [o3.insertId, productIds['fresh-baby-spinach']]
  );
  await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Highland Carrots', 'Vegetables', 1.5, 'kg', 1000, 1500)`,
    [o3.insertId, productIds['highland-carrots']]
  );
  await db.execute(
    `INSERT INTO order_items (order_id, product_id, product_name, category_name, quantity, unit, estimated_unit_price, estimated_line_total)
     VALUES (?, ?, 'Valencia Oranges', 'Fruits', 1, 'kg', 2000, 2000)`,
    [o3.insertId, productIds['valencia-oranges']]
  );
  await db.execute(
    `INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note, created_at)
     VALUES (?, 'ORDER_RECEIVED', ?, 'CUSTOMER', 'Your order has been received successfully. Please wait while our team prepares your order.', datetime('now','-1 hours'))`,
    [o3.insertId, cust1Res.insertId]
  );

  // Sample Shopping List for Customer
  const list1 = await db.execute(
    'INSERT INTO shopping_lists (customer_id, name, notes) VALUES (?, ?, ?)',
    [cust1Res.insertId, 'Weekly Family Essentials', 'Usual Sunday morning kitchen restock']
  );
  await db.execute(
    'INSERT INTO shopping_list_items (list_id, product_id, custom_name, quantity, unit, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [list1.insertId, productIds['sweet-mangoes'], 'Sweet Mangoes', 2, 'kg', 'Ripe and sweet']
  );
  await db.execute(
    'INSERT INTO shopping_list_items (list_id, product_id, custom_name, quantity, unit, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [list1.insertId, productIds['ripe-vine-tomatoes'], 'Ripe Vine Tomatoes', 3, 'kg', 'Firm for sauces']
  );
  await db.execute(
    'INSERT INTO shopping_list_items (list_id, product_id, custom_name, quantity, unit, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [list1.insertId, productIds['fresh-beef-steak'], 'Fresh Beef Steak', 1.5, 'kg', 'Lean cuts']
  );

  // Sample Notifications
  await db.execute(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    [adminRes.insertId, 'Agent Purchase Review Required', 'Eric Ndayisaba submitted 3 purchased items for order #NH00002 awaiting final pricing approval.', 'PURCHASE', `/admin/orders/${o2.insertId}`]
  );
  await db.execute(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    [adminRes.insertId, 'New Order #NH00003 Received', 'John Habimana placed a new order totaling 7,100 RWF. Assign an agent to begin shopping.', 'ORDER', `/admin/orders/${o3.insertId}`]
  );
  await db.execute(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    [agent1Res.insertId, 'Order #NH00002 Assigned', 'You have been assigned order #NH00002 for John Habimana.', 'ORDER', `/agent/orders/${o2.insertId}`]
  );
  await db.execute(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    [cust1Res.insertId, 'Order #NH00002 Shopping in Progress', 'Our agent is purchasing your fresh items. You will receive final pricing shortly.', 'ORDER', `/customer/orders/${o2.insertId}`]
  );

  // Sample WhatsApp Log
  await db.execute(
    `INSERT INTO whatsapp_logs (order_id, recipient_phone, event_type, message_body, delivery_status, provider_response)
     VALUES (?, ?, 'NEW_ORDER', ?, 'SIMULATED', 'WhatsApp Cloud API credentials not configured — logged locally.')`,
    [
      o3.insertId,
      env.ADMIN_WHATSAPP_NUMBER,
      `NEW ORDER – NEWHIGHLAND SERVICE & TRADING\n\nOrder Number: #NH00003\n\nCustomer: John Habimana\nPhone: +250788300004\nDelivery Address: KG 15 Ave, Kacyiru, Kigali\n\nRequested Products:\n- Fresh Baby Spinach – 2 bunches\n- Highland Carrots – 1.5 kg\n- Valencia Oranges – 1 kg\n\nEstimated Total: 7,100 RWF\n\nPlease log in to the admin dashboard to review this order.`,
    ]
  );

  // Sample Activity Logs
  await db.execute(
    'INSERT INTO activity_logs (user_id, role, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?, ?)',
    [cust1Res.insertId, 'CUSTOMER', 'ORDER_CREATED', 'ORDER', o3.insertId, 'Placed order #NH00003 (7,100 RWF estimated)']
  );
  await db.execute(
    'INSERT INTO activity_logs (user_id, role, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?, ?)',
    [agent1Res.insertId, 'AGENT', 'PURCHASE_SUBMITTED', 'ORDER', o2.insertId, 'Submitted 3 purchased items for order #NH00002 for admin review']
  );
  await db.execute(
    'INSERT INTO activity_logs (user_id, role, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?, ?)',
    [adminRes.insertId, 'ADMIN', 'PRICES_APPROVED', 'ORDER', o1.insertId, 'Approved final prices for order #NH00001 (Gross profit: 4,300 RWF)']
  );

  console.log('[DB] Seed completed! Demo accounts:');
  console.log('  Admin:    admin@newhighland.rw / Admin@123');
  console.log('  Agent:    agent@newhighland.rw / Agent@123');
  console.log('  Customer: customer@newhighland.rw / Customer@123');
  // Suppress unused variable notice
  void agent2Res;
}

async function initializeDatabase() {
  const client = await db.connectDb();
  if (client === 'sqlite') {
    await db.execRaw(SQLITE_SCHEMA);
  }
  // Ensure avatar_url column exists for existing databases
  try {
    await db.query('SELECT avatar_url FROM users LIMIT 1');
  } catch {
    try {
      await db.execute('ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT NULL');
    } catch {
      // ignore if already present
    }
  }
  // Ensure product_likes table exists for existing databases
  try {
    await db.execute(`CREATE TABLE IF NOT EXISTS product_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE (user_id, product_id)
    )`);
  } catch {
    // ignore if MySQL already created it via schema.sql
  }
  await seedIfEmpty();
}

module.exports = { initializeDatabase };
