const express = require('express');
const db = require('../config/db');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { upload, resolveUploadedUrl } = require('../middleware/upload');
const { slugify, sanitizePositiveNumber } = require('../utils/helpers');
const { logActivity } = require('../services/notifications');

const router = express.Router();

async function attachLikeMetadata(rows, userId) {
  if (!rows || rows.length === 0) return [];
  const counts = await db.query('SELECT product_id, COUNT(*) AS cnt FROM product_likes GROUP BY product_id');
  const countMap = {};
  for (const c of counts) countMap[c.product_id] = Number(c.cnt) || 0;

  let likedSet = new Set();
  if (userId) {
    const myLikes = await db.query('SELECT product_id FROM product_likes WHERE user_id = ?', [userId]);
    likedSet = new Set(myLikes.map((l) => l.product_id));
  }

  return rows.map((p) => ({
    ...p,
    like_count: countMap[p.id] || 0,
    liked_by_me: likedSet.has(p.id),
  }));
}

// GET /api/products/categories
router.get('/categories', async (req, res, next) => {
  try {
    const rows = await db.query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC, c.name ASC`
    );
    res.json({ categories: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/featured
router.get('/featured', optionalAuth, async (req, res, next) => {
  try {
    const rows = await db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND p.is_featured = 1
       ORDER BY p.id DESC LIMIT 12`
    );
    const enriched = await attachLikeMetadata(rows, req.user?.id);
    res.json({ products: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/liked/my
router.get('/liked/my', authenticate, async (req, res, next) => {
  try {
    const rows = await db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM product_likes pl
       JOIN products p ON p.id = pl.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE pl.user_id = ? AND p.is_active = 1
       ORDER BY pl.id DESC`,
      [req.user.id]
    );
    const enriched = await attachLikeMetadata(rows, req.user.id);
    res.json({ products: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/products
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { category, search, minPrice, maxPrice, featured, availableOnly, includeInactive, sort } = req.query;
    const conditions = [];
    const params = [];

    if (includeInactive !== 'true') {
      conditions.push('p.is_active = 1');
    }
    if (category && category !== 'all') {
      conditions.push('(c.slug = ? OR LOWER(c.name) = LOWER(?) OR p.category_id = ?)');
      params.push(category, category, Number(category) || -1);
    }
    if (search) {
      conditions.push('(LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.description, \'\')) LIKE ?)');
      const like = `%${String(search).toLowerCase()}%`;
      params.push(like, like);
    }
    if (minPrice !== undefined && minPrice !== '') {
      conditions.push('p.estimated_price >= ?');
      params.push(Number(minPrice) || 0);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      conditions.push('p.estimated_price <= ?');
      params.push(Number(maxPrice) || 99999999);
    }
    if (featured === 'true') {
      conditions.push('p.is_featured = 1');
    }
    if (availableOnly === 'true') {
      conditions.push('p.is_available = 1');
    }

    let orderBy = 'p.is_featured DESC, p.created_at DESC, p.id DESC';
    if (sort === 'price_asc') orderBy = 'p.estimated_price ASC';
    if (sort === 'price_desc') orderBy = 'p.estimated_price DESC';
    if (sort === 'name_asc') orderBy = 'p.name ASC';

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY ${orderBy}`,
      params
    );

    const enriched = await attachLikeMetadata(rows, req.user?.id);
    const deliveryFeeRow = await db.queryOne('SELECT setting_value FROM settings WHERE setting_key = ?', ['delivery_fee']);
    res.json({
      products: enriched,
      deliveryFee: Number(deliveryFeeRow?.setting_value) || 2000,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/products/:id/like — Toggle product like for logged-in user
router.post('/:id/like', authenticate, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const prod = await db.queryOne('SELECT id, name FROM products WHERE id = ? AND is_active = 1', [productId]);
    if (!prod) return res.status(404).json({ error: 'Product not found.' });

    const existing = await db.queryOne(
      'SELECT id FROM product_likes WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    let liked = false;
    if (existing) {
      await db.execute('DELETE FROM product_likes WHERE id = ?', [existing.id]);
      liked = false;
    } else {
      await db.execute('INSERT INTO product_likes (user_id, product_id) VALUES (?, ?)', [req.user.id, productId]);
      liked = true;
    }

    const cntRow = await db.queryOne('SELECT COUNT(*) AS cnt FROM product_likes WHERE product_id = ?', [productId]);
    res.json({
      productId,
      liked,
      like_count: Number(cntRow?.cnt) || 0,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:idOrSlug
router.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const val = req.params.idOrSlug;
    const isNum = /^\d+$/.test(val);
    const product = await db.queryOne(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${isNum ? 'p.id = ?' : 'p.slug = ?'}`,
      [isNum ? Number(val) : val]
    );
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const related = await db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
       LIMIT 4`,
      [product.category_id, product.id]
    );
    const [enrichedProduct] = await attachLikeMetadata([product], req.user?.id);
    const enrichedRelated = await attachLikeMetadata(related, req.user?.id);
    res.json({ product: enrichedProduct, related: enrichedRelated });
  } catch (err) {
    next(err);
  }
});

// POST /api/products — Admin only
router.post('/', authenticate, authorize('ADMIN'), upload.single('image'), async (req, res, next) => {
  try {
    const {
      name,
      category_id,
      description = '',
      estimated_price,
      unit = 'kg',
      stock_status = 'IN_STOCK',
      is_available = true,
      is_featured = false,
      image_url: bodyImageUrl,
    } = req.body || {};

    if (!name || !category_id || estimated_price === undefined) {
      return res.status(400).json({ error: 'Product name, category, and price are required.' });
    }

    const uploadedUrl = await resolveUploadedUrl(req.file);
    const finalImageUrl = uploadedUrl || bodyImageUrl || '/images/cat-vegetables.jpg';
    let slug = slugify(name);
    const dup = await db.queryOne('SELECT id FROM products WHERE slug = ?', [slug]);
    if (dup) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const price = sanitizePositiveNumber(estimated_price, 0);
    const avail = is_available === true || is_available === 'true' || is_available === '1' || is_available === 1 ? 1 : 0;
    const feat = is_featured === true || is_featured === 'true' || is_featured === '1' || is_featured === 1 ? 1 : 0;

    const result = await db.execute(
      `INSERT INTO products (category_id, name, slug, description, image_url, estimated_price, unit, stock_status, is_available, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [Number(category_id), String(name).trim(), slug, String(description).trim(), finalImageUrl, price, String(unit).trim(), stock_status, avail, feat]
    );

    const created = await db.queryOne(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
      [result.insertId]
    );

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'PRODUCT_CREATED',
      entityType: 'PRODUCT',
      entityId: created.id,
      description: `Added product: ${created.name} (${price} RWF/${unit})`,
    });

    res.status(201).json({ product: created });
  } catch (err) {
    next(err);
  }
});

// PUT /api/products/:id — Admin only
router.put('/:id', authenticate, authorize('ADMIN'), upload.single('image'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const uploadedUrl = await resolveUploadedUrl(req.file);
    const b = req.body || {};
    const toFlag = (v, fallback) => {
      if (v === undefined) return fallback;
      return v === true || v === 'true' || v === '1' || v === 1 ? 1 : 0;
    };

    await db.execute(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, image_url = ?, estimated_price = ?,
           unit = ?, stock_status = ?, is_available = ?, is_featured = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        b.category_id ? Number(b.category_id) : existing.category_id,
        b.name ? String(b.name).trim() : existing.name,
        b.description !== undefined ? String(b.description).trim() : existing.description,
        uploadedUrl || b.image_url || existing.image_url,
        b.estimated_price !== undefined ? sanitizePositiveNumber(b.estimated_price, existing.estimated_price) : existing.estimated_price,
        b.unit ? String(b.unit).trim() : existing.unit,
        b.stock_status || existing.stock_status,
        toFlag(b.is_available, existing.is_available),
        toFlag(b.is_featured, existing.is_featured),
        toFlag(b.is_active, existing.is_active),
        id,
      ]
    );

    const updated = await db.queryOne(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
      [id]
    );

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'PRODUCT_UPDATED',
      entityType: 'PRODUCT',
      entityId: id,
      description: `Updated product: ${updated.name}`,
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/products/:id — Soft deactivate by default (hard delete if ?hard=true and unreferenced)
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT id, name FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    if (req.query.hard === 'true') {
      await db.execute('DELETE FROM products WHERE id = ?', [id]);
    } else {
      await db.execute('UPDATE products SET is_active = 0, is_available = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
    }

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'PRODUCT_DEACTIVATED',
      entityType: 'PRODUCT',
      entityId: id,
      description: `Deactivated product: ${existing.name}`,
    });

    res.json({ message: 'Product removed successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
