const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { upload, resolveUploadedUrl } = require('../middleware/upload');
const { AGENT_ALLOWED_STATUSES, ORDER_STATUS_LABELS, sanitizePositiveNumber } = require('../utils/helpers');
const { createNotification, notifyRole, logActivity } = require('../services/notifications');
const { recalculateOrderFinancials, addStatusHistory } = require('../services/orderTotals');
const { notifyCustomerStatusChange } = require('../services/whatsapp');
const { hydrateOrder } = require('./orders');

const router = express.Router();

router.use(authenticate, authorize('AGENT'));

// GET /api/agent/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const agentId = req.user.id;
    const statsRow = await db.queryOne(
      `SELECT
         COUNT(*) AS total_assigned,
         SUM(CASE WHEN status IN ('ORDER_RECEIVED','ORDER_UNDER_REVIEW') THEN 1 ELSE 0 END) AS pending_orders,
         SUM(CASE WHEN status IN ('SHOPPING_IN_PROGRESS','PRICE_CONFIRMED','AWAITING_CUSTOMER_CONFIRMATION','ORDER_BEING_PREPARED','READY_FOR_DELIVERY','OUT_FOR_DELIVERY') THEN 1 ELSE 0 END) AS in_progress_orders,
         SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) AS completed_orders
       FROM orders
       WHERE assigned_agent_id = ?`,
      [agentId]
    );
    const purchasedRow = await db.queryOne(
      'SELECT COUNT(*) AS total_products_purchased, SUM(CASE WHEN review_status = \'PENDING_ADMIN_REVIEW\' THEN 1 ELSE 0 END) AS pending_reviews, SUM(CASE WHEN review_status = \'REQUIRES_CORRECTION\' THEN 1 ELSE 0 END) AS needs_correction FROM agent_purchase_submissions WHERE agent_id = ?',
      [agentId]
    );
    const unassignedRow = await db.queryOne(
      `SELECT COUNT(*) AS incoming_unassigned FROM orders WHERE assigned_agent_id IS NULL AND status IN ('ORDER_RECEIVED','ORDER_UNDER_REVIEW')`
    );

    const recentActivities = await db.query(
      'SELECT * FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 12',
      [agentId]
    );
    const assignedOrders = await db.query(
      `SELECT o.id, o.order_ref, o.status, o.delivery_address, o.estimated_total, o.created_at,
              cu.full_name AS customer_name,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o
       JOIN users cu ON cu.id = o.customer_id
       WHERE o.assigned_agent_id = ?
       ORDER BY o.id DESC LIMIT 6`,
      [agentId]
    );

    res.json({
      stats: {
        total_assigned: Number(statsRow?.total_assigned) || 0,
        pending_orders: Number(statsRow?.pending_orders) || 0,
        in_progress_orders: Number(statsRow?.in_progress_orders) || 0,
        completed_orders: Number(statsRow?.completed_orders) || 0,
        incoming_unassigned: Number(unassignedRow?.incoming_unassigned) || 0,
        total_products_purchased: Number(purchasedRow?.total_products_purchased) || 0,
        pending_reviews: Number(purchasedRow?.pending_reviews) || 0,
        needs_correction: Number(purchasedRow?.needs_correction) || 0,
      },
      recentActivities,
      assignedOrders,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/agent/orders — Incoming (unassigned) + Agent's assigned orders
router.get('/orders', async (req, res, next) => {
  try {
    const { filter = 'all' } = req.query;
    const params = [req.user.id];
    let where = '(o.assigned_agent_id = ? OR o.assigned_agent_id IS NULL)';

    if (filter === 'assigned') {
      where = 'o.assigned_agent_id = ?';
    } else if (filter === 'unassigned') {
      where = 'o.assigned_agent_id IS NULL AND o.status IN (\'ORDER_RECEIVED\',\'ORDER_UNDER_REVIEW\')';
      params.length = 0;
    } else if (filter === 'pending') {
      where = '(o.assigned_agent_id = ? OR o.assigned_agent_id IS NULL) AND o.status IN (\'ORDER_RECEIVED\',\'ORDER_UNDER_REVIEW\')';
    } else if (filter === 'processing') {
      where = 'o.assigned_agent_id = ? AND o.status IN (\'SHOPPING_IN_PROGRESS\',\'PRICE_CONFIRMED\',\'AWAITING_CUSTOMER_CONFIRMATION\',\'ORDER_BEING_PREPARED\',\'READY_FOR_DELIVERY\',\'OUT_FOR_DELIVERY\')';
    } else if (filter === 'completed') {
      where = 'o.assigned_agent_id = ? AND o.status = \'DELIVERED\'';
    }

    const orders = await db.query(
      `SELECT o.id, o.order_ref, o.status, o.delivery_address, o.customer_phone,
              o.estimated_total, o.final_total, o.assigned_agent_id, o.created_at, o.updated_at,
              cu.full_name AS customer_name,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
              (SELECT COUNT(*) FROM agent_purchase_submissions s WHERE s.order_id = o.id) AS submission_count
       FROM orders o
       JOIN users cu ON cu.id = o.customer_id
       WHERE ${where}
       ORDER BY o.id DESC`,
      params
    );
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// POST /api/agent/orders/:id/accept — Agent accepts an order
router.post('/orders/:id/accept', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.assigned_agent_id && order.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'This order is already assigned to another agent.' });
    }

    const nextStatus = order.status === 'ORDER_RECEIVED' ? 'SHOPPING_IN_PROGRESS' : order.status;
    await db.execute(
      'UPDATE orders SET assigned_agent_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [req.user.id, nextStatus, id]
    );
    await addStatusHistory(id, nextStatus, req.user, `Agent ${req.user.full_name} accepted the order.`);

    await createNotification({
      userId: order.customer_id,
      title: `Order ${order.order_ref} Accepted`,
      message: `Agent ${req.user.full_name} is now handling your order.`,
      type: 'ORDER',
      link: `/customer/orders/${id}`,
    });
    await notifyRole('ADMIN', {
      title: `Order ${order.order_ref} Accepted by Agent`,
      message: `${req.user.full_name} accepted order ${order.order_ref}.`,
      type: 'ORDER',
      link: `/admin/orders/${id}`,
    });
    await logActivity({
      userId: req.user.id,
      role: 'AGENT',
      action: 'ORDER_ACCEPTED',
      entityType: 'ORDER',
      entityId: id,
      description: `Accepted order ${order.order_ref}`,
    });

    const hydrated = await hydrateOrder(id, 'AGENT');
    res.json({ message: 'Order accepted successfully.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/agent/orders/:id/status — Agent updates operational status
router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status, note = '' } = req.body || {};
    if (!AGENT_ALLOWED_STATUSES.has(status)) {
      return res.status(403).json({ error: 'Agents cannot set this order status. Price confirmation and cancellation require admin approval.' });
    }

    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'You must be assigned to this order to update its status.' });
    }

    await db.execute('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    const label = ORDER_STATUS_LABELS[status] || status;
    await addStatusHistory(id, status, req.user, String(note || `Status updated to ${label}.`).trim());

    await createNotification({
      userId: order.customer_id,
      title: `Order ${order.order_ref}: ${label}`,
      message: note || `Your order status is now "${label}".`,
      type: 'ORDER',
      link: `/customer/orders/${id}`,
    });
    await notifyRole('ADMIN', {
      title: `Order ${order.order_ref}: ${label}`,
      message: `Updated by agent ${req.user.full_name}.`,
      type: 'ORDER',
      link: `/admin/orders/${id}`,
    });
    await logActivity({
      userId: req.user.id,
      role: 'AGENT',
      action: 'STATUS_UPDATED',
      entityType: 'ORDER',
      entityId: id,
      description: `Updated ${order.order_ref} to ${label}`,
    });

    if (['READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status)) {
      const freshOrder = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
      await notifyCustomerStatusChange({ order: freshOrder, status, note }).catch(() => {});
    }

    const hydrated = await hydrateOrder(id, 'AGENT');
    res.json({ message: `Order status updated to ${label}.`, ...hydrated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/agent/orders/:id/notes — Communicate important order info to admin
router.put('/orders/:id/notes', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { agent_notes = '' } = req.body || {};
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'Not assigned to this order.' });
    }
    await db.execute('UPDATE orders SET agent_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [String(agent_notes).trim(), id]);
    await notifyRole('ADMIN', {
      title: `Agent Note on ${order.order_ref}`,
      message: `${req.user.full_name}: ${String(agent_notes).trim().slice(0, 140)}`,
      type: 'NOTE',
      link: `/admin/orders/${id}`,
    });
    const hydrated = await hydrateOrder(id, 'AGENT');
    res.json({ message: 'Note sent to admin.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// POST /api/agent/orders/:id/submissions — Record purchased product & actual cost (NO selling price allowed!)
router.post('/orders/:id/submissions', upload.single('image'), async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'Please accept this order before submitting purchases.' });
    }

    const {
      order_item_id = null,
      product_name,
      category_name = 'Fruits',
      actual_purchase_price,
      quantity_purchased,
      unit = 'kg',
      supplier_name = '',
      agent_notes = '',
    } = req.body || {};

    if (!product_name || actual_purchase_price === undefined || quantity_purchased === undefined) {
      return res.status(400).json({ error: 'Product name, actual purchase price, and quantity are required.' });
    }

    const price = sanitizePositiveNumber(actual_purchase_price, -1);
    const qty = sanitizePositiveNumber(quantity_purchased, -1);
    if (price <= 0 || qty <= 0) {
      return res.status(400).json({ error: 'Purchase price and quantity must be greater than zero.' });
    }

    const imageUrl = await resolveUploadedUrl(req.file);

    const ins = await db.execute(
      `INSERT INTO agent_purchase_submissions (
        order_id, order_item_id, agent_id, product_name, category_name, image_url,
        actual_purchase_price, quantity_purchased, unit, supplier_name, agent_notes, review_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_ADMIN_REVIEW')`,
      [
        orderId,
        order_item_id ? Number(order_item_id) : null,
        req.user.id,
        String(product_name).trim(),
        String(category_name).trim(),
        imageUrl,
        price,
        qty,
        String(unit).trim(),
        String(supplier_name || '').trim() || null,
        String(agent_notes || '').trim() || null,
      ]
    );

    await recalculateOrderFinancials(orderId);

    await notifyRole('ADMIN', {
      title: `Purchase Submitted — ${order.order_ref}`,
      message: `${req.user.full_name} logged ${qty} ${unit} of ${product_name} at ${price.toLocaleString()} RWF/${unit}. Awaiting your price approval.`,
      type: 'PURCHASE',
      link: `/admin/orders/${orderId}`,
    });
    await logActivity({
      userId: req.user.id,
      role: 'AGENT',
      action: 'PURCHASE_SUBMITTED',
      entityType: 'SUBMISSION',
      entityId: ins.insertId,
      description: `Submitted purchase for ${order.order_ref}: ${product_name} (${qty} ${unit} @ ${price.toLocaleString()} RWF)`,
    });

    const hydrated = await hydrateOrder(orderId, 'AGENT');
    res.status(201).json({ message: 'Purchased product submitted to admin for review and pricing.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/agent/submissions/:subId — Edit & resubmit when Pending or Requires Correction (cannot touch final_selling_price)
router.put('/submissions/:subId', upload.single('image'), async (req, res, next) => {
  try {
    const subId = Number(req.params.subId);
    const sub = await db.queryOne('SELECT * FROM agent_purchase_submissions WHERE id = ? AND agent_id = ?', [subId, req.user.id]);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });
    if (sub.review_status === 'APPROVED') {
      return res.status(400).json({ error: 'Approved submissions cannot be modified by an agent.' });
    }

    const b = req.body || {};
    const imageUrl = await resolveUploadedUrl(req.file);

    await db.execute(
      `UPDATE agent_purchase_submissions
       SET product_name = ?, category_name = ?, image_url = ?, actual_purchase_price = ?,
           quantity_purchased = ?, unit = ?, supplier_name = ?, agent_notes = ?,
           review_status = 'PENDING_ADMIN_REVIEW', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        b.product_name ? String(b.product_name).trim() : sub.product_name,
        b.category_name ? String(b.category_name).trim() : sub.category_name,
        imageUrl || sub.image_url,
        b.actual_purchase_price !== undefined ? sanitizePositiveNumber(b.actual_purchase_price, sub.actual_purchase_price) : sub.actual_purchase_price,
        b.quantity_purchased !== undefined ? sanitizePositiveNumber(b.quantity_purchased, sub.quantity_purchased) : sub.quantity_purchased,
        b.unit ? String(b.unit).trim() : sub.unit,
        b.supplier_name !== undefined ? String(b.supplier_name).trim() || null : sub.supplier_name,
        b.agent_notes !== undefined ? String(b.agent_notes).trim() || null : sub.agent_notes,
        subId,
      ]
    );

    await recalculateOrderFinancials(sub.order_id);
    await notifyRole('ADMIN', {
      title: 'Purchase Submission Updated',
      message: `${req.user.full_name} corrected and resubmitted "${b.product_name || sub.product_name}" for review.`,
      type: 'PURCHASE',
      link: `/admin/orders/${sub.order_id}`,
    });

    const hydrated = await hydrateOrder(sub.order_id, 'AGENT');
    res.json({ message: 'Submission updated and sent back for admin review.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// GET /api/agent/submissions — View all submissions by this agent
router.get('/submissions', async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [req.user.id];
    let extra = '';
    if (status && status !== 'ALL') {
      extra = 'AND s.review_status = ?';
      params.push(status);
    }
    const rows = await db.query(
      `SELECT s.*, o.order_ref, cu.full_name AS customer_name
       FROM agent_purchase_submissions s
       JOIN orders o ON o.id = s.order_id
       JOIN users cu ON cu.id = o.customer_id
       WHERE s.agent_id = ? ${extra}
       ORDER BY s.id DESC`,
      params
    );
    res.json({ submissions: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/agent/orders/:id/substitutions — Report unavailable item & suggest alternative
router.post('/orders/:id/substitutions', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { order_item_id, suggested_product_name, suggested_quantity, suggested_unit = 'kg', estimated_price = 0, reason = '' } = req.body || {};

    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'Not assigned to this order.' });
    }
    const item = await db.queryOne('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [Number(order_item_id), orderId]);
    if (!item) return res.status(404).json({ error: 'Order item not found.' });

    if (!suggested_product_name) {
      await db.execute('UPDATE order_items SET availability_status = \'UNAVAILABLE\' WHERE id = ?', [item.id]);
      await createNotification({
        userId: order.customer_id,
        title: `Item Unavailable — ${order.order_ref}`,
        message: `"${item.product_name}" is currently unavailable. Our team will follow up shortly.`,
        type: 'SUBSTITUTION',
        link: `/customer/orders/${orderId}`,
      });
      const hydrated = await hydrateOrder(orderId, 'AGENT');
      return res.json({ message: 'Item marked unavailable.', ...hydrated });
    }

    await db.execute(
      `INSERT INTO substitutions (
        order_id, order_item_id, agent_id, original_product_name,
        suggested_product_name, suggested_quantity, suggested_unit, estimated_price, reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        item.id,
        req.user.id,
        item.product_name,
        String(suggested_product_name).trim(),
        sanitizePositiveNumber(suggested_quantity, item.quantity),
        String(suggested_unit).trim(),
        sanitizePositiveNumber(estimated_price, 0),
        String(reason || '').trim() || null,
      ]
    );
    await db.execute('UPDATE order_items SET availability_status = \'SUBSTITUTION_PROPOSED\' WHERE id = ?', [item.id]);

    await createNotification({
      userId: order.customer_id,
      title: `Substitution Suggested — ${order.order_ref}`,
      message: `"${item.product_name}" is unavailable. Our agent suggests "${suggested_product_name}". Please approve or reject.`,
      type: 'SUBSTITUTION',
      link: `/customer/orders/${orderId}`,
    });
    await notifyRole('ADMIN', {
      title: `Substitution Suggested — ${order.order_ref}`,
      message: `${req.user.full_name} suggested replacing ${item.product_name} with ${suggested_product_name}.`,
      type: 'SUBSTITUTION',
      link: `/admin/orders/${orderId}`,
    });

    const hydrated = await hydrateOrder(orderId, 'AGENT');
    res.status(201).json({ message: 'Substitution suggestion sent to customer for approval.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
