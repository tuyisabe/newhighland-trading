const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { sanitizePositiveNumber } = require('../utils/helpers');

const router = express.Router();

router.use(authenticate, authorize('CUSTOMER'));

// GET /api/shopping-lists
router.get('/', async (req, res, next) => {
  try {
    const lists = await db.query(
      'SELECT * FROM shopping_lists WHERE customer_id = ? ORDER BY updated_at DESC, id DESC',
      [req.user.id]
    );
    for (const list of lists) {
      list.items = await db.query(
        `SELECT sli.*, p.estimated_price, p.image_url, p.is_available, c.name AS category_name
         FROM shopping_list_items sli
         LEFT JOIN products p ON p.id = sli.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE sli.list_id = ?`,
        [list.id]
      );
    }
    res.json({ lists });
  } catch (err) {
    next(err);
  }
});

// POST /api/shopping-lists
router.post('/', async (req, res, next) => {
  try {
    const { name, notes = '', items = [] } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Shopping list name is required.' });
    }
    const created = await db.execute(
      'INSERT INTO shopping_lists (customer_id, name, notes) VALUES (?, ?, ?)',
      [req.user.id, String(name).trim(), String(notes).trim() || null]
    );
    for (const item of items) {
      if (!item.custom_name && !item.product_name) continue;
      await db.execute(
        'INSERT INTO shopping_list_items (list_id, product_id, custom_name, quantity, unit, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [
          created.insertId,
          item.product_id || null,
          String(item.custom_name || item.product_name).trim(),
          sanitizePositiveNumber(item.quantity, 1) || 1,
          String(item.unit || 'kg').trim(),
          String(item.notes || '').trim() || null,
        ]
      );
    }
    const list = await db.queryOne('SELECT * FROM shopping_lists WHERE id = ?', [created.insertId]);
    list.items = await db.query(
      `SELECT sli.*, p.estimated_price, p.image_url, p.is_available, c.name AS category_name
       FROM shopping_list_items sli
       LEFT JOIN products p ON p.id = sli.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE sli.list_id = ?`,
      [list.id]
    );
    res.status(201).json({ list });
  } catch (err) {
    next(err);
  }
});

// POST /api/shopping-lists/:id/items
router.post('/:id/items', async (req, res, next) => {
  try {
    const listId = Number(req.params.id);
    const list = await db.queryOne('SELECT * FROM shopping_lists WHERE id = ? AND customer_id = ?', [listId, req.user.id]);
    if (!list) return res.status(404).json({ error: 'Shopping list not found.' });

    const { product_id = null, custom_name, quantity = 1, unit = 'kg', notes = '' } = req.body || {};
    let resolvedName = custom_name;
    let resolvedUnit = unit;
    if (product_id) {
      const p = await db.queryOne('SELECT name, unit FROM products WHERE id = ?', [Number(product_id)]);
      if (p) {
        resolvedName = resolvedName || p.name;
        resolvedUnit = resolvedUnit || p.unit;
      }
    }
    if (!resolvedName) return res.status(400).json({ error: 'Item name is required.' });

    const ins = await db.execute(
      'INSERT INTO shopping_list_items (list_id, product_id, custom_name, quantity, unit, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [listId, product_id ? Number(product_id) : null, String(resolvedName).trim(), sanitizePositiveNumber(quantity, 1) || 1, String(resolvedUnit).trim(), String(notes || '').trim() || null]
    );
    await db.execute('UPDATE shopping_lists SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [listId]);
    const item = await db.queryOne(
      `SELECT sli.*, p.estimated_price, p.image_url, p.is_available, c.name AS category_name
       FROM shopping_list_items sli
       LEFT JOIN products p ON p.id = sli.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE sli.id = ?`,
      [ins.insertId]
    );
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/shopping-lists/:id/items/:itemId
router.delete('/:id/items/:itemId', async (req, res, next) => {
  try {
    const listId = Number(req.params.id);
    const list = await db.queryOne('SELECT id FROM shopping_lists WHERE id = ? AND customer_id = ?', [listId, req.user.id]);
    if (!list) return res.status(404).json({ error: 'Shopping list not found.' });
    await db.execute('DELETE FROM shopping_list_items WHERE id = ? AND list_id = ?', [Number(req.params.itemId), listId]);
    res.json({ message: 'Item removed from list.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/shopping-lists/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const listId = Number(req.params.id);
    await db.execute('DELETE FROM shopping_lists WHERE id = ? AND customer_id = ?', [listId, req.user.id]);
    res.json({ message: 'Shopping list deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
