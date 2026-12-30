const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { ORDER_STATUSES, ORDER_STATUS_LABELS, REVIEW_STATUSES, sanitizePositiveNumber } = require('../utils/helpers');
const { createNotification, logActivity } = require('../services/notifications');
const { recalculateOrderFinancials, addStatusHistory } = require('../services/orderTotals');
const { notifyCustomerStatusChange } = require('../services/whatsapp');
const { hydrateOrder } = require('./orders');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const counts = await db.queryOne(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'CUSTOMER') AS total_customers,
        (SELECT COUNT(*) FROM users WHERE role = 'AGENT') AS total_agents,
        (SELECT COUNT(*) FROM products WHERE is_active = 1) AS total_products,
        (SELECT COUNT(*) FROM orders) AS total_orders,
        (SELECT COUNT(*) FROM orders WHERE status IN ('ORDER_RECEIVED','ORDER_UNDER_REVIEW','SHOPPING_IN_PROGRESS','PRICE_CONFIRMED','AWAITING_CUSTOMER_CONFIRMATION')) AS pending_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'DELIVERED') AS completed_orders,
        (SELECT COUNT(*) FROM agent_purchase_submissions WHERE review_status = 'PENDING_ADMIN_REVIEW') AS pending_approvals,
        (SELECT COALESCE(SUM(final_total), 0) FROM orders WHERE status != 'CANCELLED' AND final_total > 0) AS total_sales,
        (SELECT COALESCE(SUM(gross_profit), 0) FROM orders WHERE status != 'CANCELLED' AND final_total > 0) AS total_profit,
        (SELECT COALESCE(SUM(final_subtotal), 0) FROM orders WHERE status = 'DELIVERED') AS delivered_revenue
    `);

    const statusBreakdown = await db.query(
      `SELECT status, COUNT(*) AS count FROM orders GROUP BY status`
    );

    const categorySales = await db.query(`
      SELECT category_name AS name,
             COUNT(*) AS items_count,
             COALESCE(SUM(quantity_purchased * COALESCE(final_selling_price, actual_purchase_price)), 0) AS revenue
      FROM agent_purchase_submissions
      WHERE review_status != 'REJECTED'
      GROUP BY category_name
    `);

    const revenueSeries = await db.query(`
      SELECT substr(created_at, 1, 10) AS date,
             COUNT(*) AS orders,
             COALESCE(SUM(CASE WHEN final_total > 0 THEN final_total ELSE estimated_total END), 0) AS sales,
             COALESCE(SUM(gross_profit), 0) AS profit
      FROM orders
      WHERE status != 'CANCELLED'
      GROUP BY substr(created_at, 1, 10)
      ORDER BY date ASC
      LIMIT 14
    `);

    const recentOrders = await db.query(`
      SELECT o.id, o.order_ref, o.status, o.estimated_total, o.final_total, o.gross_profit,
             o.created_at, cu.full_name AS customer_name, ag.full_name AS agent_name,
             (SELECT COUNT(*) FROM agent_purchase_submissions s WHERE s.order_id = o.id AND s.review_status = 'PENDING_ADMIN_REVIEW') AS pending_subs
      FROM orders o
      JOIN users cu ON cu.id = o.customer_id
      LEFT JOIN users ag ON ag.id = o.assigned_agent_id
      ORDER BY o.id DESC
      LIMIT 8
    `);

    const recentActivities = await db.query(
      `SELECT a.*, u.full_name AS user_name
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.id DESC
       LIMIT 12`
    );

    res.json({
      stats: {
        total_customers: Number(counts?.total_customers) || 0,
        total_agents: Number(counts?.total_agents) || 0,
        total_products: Number(counts?.total_products) || 0,
        total_orders: Number(counts?.total_orders) || 0,
        pending_orders: Number(counts?.pending_orders) || 0,
        completed_orders: Number(counts?.completed_orders) || 0,
        pending_approvals: Number(counts?.pending_approvals) || 0,
        total_sales: Number(counts?.total_sales) || 0,
        total_profit: Number(counts?.total_profit) || 0,
        delivered_revenue: Number(counts?.delivered_revenue) || 0,
      },
      statusBreakdown: statusBreakdown.map((r) => ({
        status: r.status,
        label: ORDER_STATUS_LABELS[r.status] || r.status,
        count: Number(r.count),
      })),
      categorySales,
      revenueSeries,
      recentOrders,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders
router.get('/orders', async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const params = [];
    if (status && status !== 'ALL') {
      conditions.push('o.status = ?');
      params.push(status);
    }
    if (search) {
      const like = `%${String(search).toLowerCase()}%`;
      conditions.push('(LOWER(o.order_ref) LIKE ? OR LOWER(cu.full_name) LIKE ? OR LOWER(o.delivery_address) LIKE ?)');
      params.push(like, like, like);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orders = await db.query(
      `SELECT o.*, cu.full_name AS customer_name, cu.email AS customer_email, ag.full_name AS agent_name,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
              (SELECT COUNT(*) FROM agent_purchase_submissions s WHERE s.order_id = o.id AND s.review_status = 'PENDING_ADMIN_REVIEW') AS pending_subs
       FROM orders o
       JOIN users cu ON cu.id = o.customer_id
       LEFT JOIN users ag ON ag.id = o.assigned_agent_id
       ${where}
       ORDER BY o.id DESC`,
      params
    );
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/orders/:id/assign — Assign order to an agent
router.put('/orders/:id/assign', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { agent_id } = req.body || {};
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const agent = await db.queryOne('SELECT id, full_name FROM users WHERE id = ? AND role = \'AGENT\' AND is_active = 1', [Number(agent_id)]);
    if (!agent) return res.status(404).json({ error: 'Active agent not found.' });

    const nextStatus = order.status === 'ORDER_RECEIVED' ? 'ORDER_UNDER_REVIEW' : order.status;
    await db.execute(
      'UPDATE orders SET assigned_agent_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [agent.id, nextStatus, id]
    );
    await addStatusHistory(id, nextStatus, req.user, `Assigned to agent ${agent.full_name}.`);

    await createNotification({
      userId: agent.id,
      title: `New Order Assigned: ${order.order_ref}`,
      message: `Please review and begin shopping for ${order.order_ref}.`,
      type: 'ORDER',
      link: `/agent/orders/${id}`,
    });
    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'ORDER_ASSIGNED',
      entityType: 'ORDER',
      entityId: id,
      description: `Assigned ${order.order_ref} to agent ${agent.full_name}`,
    });

    const hydrated = await hydrateOrder(id, 'ADMIN');
    res.json({ message: `Order assigned to ${agent.full_name}.`, ...hydrated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/orders/:id — Update order details (status, delivery_fee, admin_notes, address)
router.put('/orders/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const b = req.body || {};
    const newStatus = b.status && ORDER_STATUSES.includes(b.status) ? b.status : order.status;
    const newDeliveryFee = b.delivery_fee !== undefined ? sanitizePositiveNumber(b.delivery_fee, order.delivery_fee) : order.delivery_fee;

    const subtotal = Number(order.final_subtotal) || Number(order.estimated_subtotal) || 0;
    const nextFinalTotal = Math.round((subtotal + newDeliveryFee) * 100) / 100;

    await db.execute(
      `UPDATE orders
       SET status = ?, delivery_fee = ?, final_subtotal = ?, final_total = ?, delivery_address = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        newStatus,
        newDeliveryFee,
        subtotal,
        nextFinalTotal,
        b.delivery_address !== undefined ? String(b.delivery_address).trim() : order.delivery_address,
        b.admin_notes !== undefined ? String(b.admin_notes).trim() : order.admin_notes,
        id,
      ]
    );

    if (newStatus !== order.status) {
      const label = ORDER_STATUS_LABELS[newStatus] || newStatus;
      await addStatusHistory(id, newStatus, req.user, b.note || `Admin updated status to ${label}.`);
      await createNotification({
        userId: order.customer_id,
        title: `Order ${order.order_ref}: ${label}`,
        message: b.note || `Your order status is now "${label}".`,
        type: 'ORDER',
        link: `/customer/orders/${id}`,
      });
      const freshOrder = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
      await notifyCustomerStatusChange({ order: freshOrder, status: newStatus, note: b.note || '' }).catch(() => {});
    }

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'ORDER_UPDATED',
      entityType: 'ORDER',
      entityId: id,
      description: `Updated order ${order.order_ref}${newStatus !== order.status ? ` (status: ${ORDER_STATUS_LABELS[newStatus]})` : ''}`,
    });

    const hydrated = await hydrateOrder(id, 'ADMIN');
    res.json({ message: 'Order updated.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/submissions/:subId/review — Admin edits product info, sets final selling price, approves/rejects/requests correction
router.put('/submissions/:subId/review', async (req, res, next) => {
  try {
    const subId = Number(req.params.subId);
    const sub = await db.queryOne('SELECT * FROM agent_purchase_submissions WHERE id = ?', [subId]);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });

    const b = req.body || {};
    const reviewStatus = REVIEW_STATUSES.includes(b.review_status) ? b.review_status : 'APPROVED';

    let finalSellingPrice = b.final_selling_price !== undefined && b.final_selling_price !== ''
      ? sanitizePositiveNumber(b.final_selling_price, 0)
      : (sub.final_selling_price !== null ? Number(sub.final_selling_price) : null);

    if (reviewStatus === 'APPROVED' && (!finalSellingPrice || finalSellingPrice <= 0)) {
      return res.status(400).json({ error: 'Please enter a final selling price before approving.' });
    }

    const updatedQty = b.quantity_purchased !== undefined ? sanitizePositiveNumber(b.quantity_purchased, sub.quantity_purchased) : sub.quantity_purchased;
    const updatedCost = b.actual_purchase_price !== undefined ? sanitizePositiveNumber(b.actual_purchase_price, sub.actual_purchase_price) : sub.actual_purchase_price;
    const updatedName = b.product_name ? String(b.product_name).trim() : sub.product_name;
    const updatedCategory = b.category_name ? String(b.category_name).trim() : sub.category_name;
    const updatedUnit = b.unit ? String(b.unit).trim() : sub.unit;

    await db.execute(
      `UPDATE agent_purchase_submissions
       SET product_name = ?, category_name = ?, actual_purchase_price = ?, quantity_purchased = ?,
           unit = ?, final_selling_price = ?, review_status = ?, admin_review_notes = ?,
           reviewed_by_admin_id = ?, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        updatedName,
        updatedCategory,
        updatedCost,
        updatedQty,
        updatedUnit,
        finalSellingPrice,
        reviewStatus,
        String(b.admin_review_notes || '').trim() || null,
        req.user.id,
        subId,
      ]
    );

    if (reviewStatus === 'APPROVED' && sub.order_item_id && finalSellingPrice > 0) {
      await db.execute(
        'UPDATE order_items SET final_unit_price = ?, final_line_total = ? WHERE id = ?',
        [finalSellingPrice, Math.round(finalSellingPrice * updatedQty * 100) / 100, sub.order_item_id]
      );
    }

    await recalculateOrderFinancials(sub.order_id);

    const statusLabelMap = {
      APPROVED: 'Approved',
      REJECTED: 'Rejected',
      REQUIRES_CORRECTION: 'Requires Correction',
      PENDING_ADMIN_REVIEW: 'Pending Review',
    };
    await createNotification({
      userId: sub.agent_id,
      title: `Submission ${statusLabelMap[reviewStatus]}: ${updatedName}`,
      message: b.admin_review_notes || `Admin marked your submission "${updatedName}" as ${statusLabelMap[reviewStatus]}.`,
      type: 'PURCHASE',
      link: `/agent/orders/${sub.order_id}`,
    });

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: `SUBMISSION_${reviewStatus}`,
      entityType: 'SUBMISSION',
      entityId: subId,
      description: `${statusLabelMap[reviewStatus]} "${updatedName}"${finalSellingPrice ? ` at ${finalSellingPrice.toLocaleString()} RWF/${updatedUnit}` : ''}`,
    });

    const hydrated = await hydrateOrder(sub.order_id, 'ADMIN');
    res.json({ message: `Submission marked as ${statusLabelMap[reviewStatus]}.`, ...hydrated });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/orders/:id/publish-prices — Confirm final prices & send to customer for confirmation
router.post('/orders/:id/publish-prices', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const approvedSubs = await db.query(
      'SELECT COUNT(*) AS cnt FROM agent_purchase_submissions WHERE order_id = ? AND review_status = \'APPROVED\'',
      [id]
    );
    if (!approvedSubs[0] || Number(approvedSubs[0].cnt) === 0) {
      return res.status(400).json({ error: 'Approve at least one purchased item with a final selling price first.' });
    }

    const financials = await recalculateOrderFinancials(id);
    await db.execute(
      `UPDATE orders
       SET status = 'AWAITING_CUSTOMER_CONFIRMATION', prices_approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [id]
    );

    await addStatusHistory(id, 'PRICE_CONFIRMED', req.user, `Final prices confirmed by admin. Subtotal: ${Math.round(financials.finalSubtotal).toLocaleString()} RWF.`);
    await addStatusHistory(id, 'AWAITING_CUSTOMER_CONFIRMATION', req.user, `Sent to customer for confirmation. Total incl. delivery: ${Math.round(financials.finalTotal).toLocaleString()} RWF.`);

    await createNotification({
      userId: order.customer_id,
      title: `Final Price Ready — ${order.order_ref}`,
      message: `Your final order total is ${Math.round(financials.finalTotal).toLocaleString()} RWF (incl. delivery). Please review and confirm before delivery.`,
      type: 'ORDER',
      link: `/customer/orders/${id}`,
    });

    const freshOrder = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    await notifyCustomerStatusChange({
      order: freshOrder,
      status: 'AWAITING_CUSTOMER_CONFIRMATION',
    }).catch(() => {});

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'PRICES_PUBLISHED',
      entityType: 'ORDER',
      entityId: id,
      description: `Published final prices for ${order.order_ref} (${Math.round(financials.finalTotal).toLocaleString()} RWF, profit ${Math.round(financials.grossProfit).toLocaleString()} RWF)`,
    });

    const hydrated = await hydrateOrder(id, 'ADMIN');
    res.json({ message: 'Final prices approved and sent to the customer for confirmation.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { role } = req.query;
    const params = [];
    let where = '';
    if (role && ['ADMIN', 'AGENT', 'CUSTOMER'].includes(role)) {
      where = 'WHERE u.role = ?';
      params.push(role);
    }
    const users = await db.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.address, u.is_active, u.permissions_json, u.created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.customer_id = u.id) AS customer_orders,
              (SELECT COUNT(*) FROM orders o WHERE o.assigned_agent_id = u.id) AS agent_orders
       FROM users u
       ${where}
       ORDER BY u.role ASC, u.id DESC`,
      params
    );
    res.json({
      users: users.map((u) => ({
        ...u,
        is_active: Boolean(u.is_active),
        permissions: u.permissions_json ? JSON.parse(u.permissions_json) : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/users/agents — Create agent account
router.post('/users/agents', async (req, res, next) => {
  try {
    const { full_name, email, phone, password, address = '', permissions = null } = req.body || {};
    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const dup = await db.queryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (dup) return res.status(409).json({ error: 'Email already exists.' });

    const hash = await bcrypt.hash(String(password), 10);
    const ins = await db.execute(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active, permissions_json)
       VALUES (?, ?, ?, ?, 'AGENT', ?, 1, ?)`,
      [String(full_name).trim(), cleanEmail, String(phone).trim(), hash, String(address).trim() || null, permissions ? JSON.stringify(permissions) : null]
    );
    const user = await db.queryOne('SELECT id, full_name, email, phone, role, address, is_active, created_at FROM users WHERE id = ?', [ins.insertId]);

    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'AGENT_CREATED',
      entityType: 'USER',
      entityId: user.id,
      description: `Created agent account: ${user.full_name}`,
    });

    res.status(201).json({ user: { ...user, is_active: Boolean(user.is_active) } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/users/:id — Edit user / activate / deactivate / permissions
router.put('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM users WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'User not found.' });

    const b = req.body || {};
    const isActive = b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active;
    const permsJson = b.permissions !== undefined ? (b.permissions ? JSON.stringify(b.permissions) : null) : existing.permissions_json;

    await db.execute(
      `UPDATE users SET full_name = ?, phone = ?, address = ?, is_active = ?, permissions_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [
        b.full_name ? String(b.full_name).trim() : existing.full_name,
        b.phone ? String(b.phone).trim() : existing.phone,
        b.address !== undefined ? String(b.address).trim() || null : existing.address,
        isActive,
        permsJson,
        id,
      ]
    );

    if (b.password && String(b.password).length >= 6) {
      const hash = await bcrypt.hash(String(b.password), 10);
      await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, id]);
    }

    const updated = await db.queryOne('SELECT id, full_name, email, phone, role, address, is_active, permissions_json FROM users WHERE id = ?', [id]);
    await logActivity({
      userId: req.user.id,
      role: 'ADMIN',
      action: 'USER_UPDATED',
      entityType: 'USER',
      entityId: id,
      description: `Updated ${updated.role} account: ${updated.full_name} (active: ${Boolean(updated.is_active)})`,
    });

    res.json({
      user: {
        ...updated,
        is_active: Boolean(updated.is_active),
        permissions: updated.permissions_json ? JSON.parse(updated.permissions_json) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/whatsapp-logs
router.get('/whatsapp-logs', async (req, res, next) => {
  try {
    const logs = await db.query(
      `SELECT w.*, o.order_ref
       FROM whatsapp_logs w
       LEFT JOIN orders o ON o.id = w.order_id
       ORDER BY w.id DESC LIMIT 50`
    );
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/messages — Contact form inquiries
router.get('/messages', async (req, res, next) => {
  try {
    const messages = await db.query('SELECT * FROM contact_messages ORDER BY id DESC');
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/messages/:id
router.put('/messages/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    if (!['NEW', 'READ', 'RESOLVED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    await db.execute('UPDATE contact_messages SET status = ? WHERE id = ?', [status, id]);
    res.json({ message: 'Message status updated.' });
  } catch (err) {
    next(err);
  }
});

// GET / PUT /api/admin/settings
router.get('/settings', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT setting_key, setting_value FROM settings');
    const settings = {};
    for (const r of rows) settings[r.setting_key] = r.setting_value;
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const { delivery_fee, admin_whatsapp } = req.body || {};
    if (delivery_fee !== undefined) {
      await db.execute('UPDATE settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?', [String(sanitizePositiveNumber(delivery_fee, 2000)), 'delivery_fee']);
    }
    if (admin_whatsapp !== undefined) {
      await db.execute('UPDATE settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?', [String(admin_whatsapp).trim(), 'admin_whatsapp']);
    }
    res.json({ message: 'Settings saved.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
