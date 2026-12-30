const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { formatOrderRef, sanitizePositiveNumber, ORDER_STATUS_LABELS } = require('../utils/helpers');
const { notifyAdminNewOrder, notifyCustomerStatusChange } = require('../services/whatsapp');
const { createNotification, notifyRole, logActivity } = require('../services/notifications');
const { addStatusHistory } = require('../services/orderTotals');
const env = require('../config/env');

const router = express.Router();

async function hydrateOrder(orderId, role) {
  const order = await db.queryOne(
    `SELECT o.*,
            cu.full_name AS customer_name, cu.email AS customer_email,
            ag.full_name AS agent_name, ag.phone AS agent_phone
     FROM orders o
     JOIN users cu ON cu.id = o.customer_id
     LEFT JOIN users ag ON ag.id = o.assigned_agent_id
     WHERE o.id = ?`,
    [orderId]
  );
  if (!order) return null;

  const items = await db.query(
    `SELECT oi.*, p.image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    [orderId]
  );

  const history = await db.query(
    `SELECT h.*, u.full_name AS changed_by_name
     FROM order_status_history h
     LEFT JOIN users u ON u.id = h.changed_by_user_id
     WHERE h.order_id = ?
     ORDER BY h.id ASC`,
    [orderId]
  );

  const substitutions = await db.query(
    `SELECT s.*, u.full_name AS agent_name
     FROM substitutions s
     JOIN users u ON u.id = s.agent_id
     WHERE s.order_id = ?
     ORDER BY s.id DESC`,
    [orderId]
  );

  let submissions = [];
  if (role === 'ADMIN' || role === 'AGENT') {
    submissions = await db.query(
      `SELECT s.*, u.full_name AS agent_name, adm.full_name AS admin_name
       FROM agent_purchase_submissions s
       JOIN users u ON u.id = s.agent_id
       LEFT JOIN users adm ON adm.id = s.reviewed_by_admin_id
       WHERE s.order_id = ?
       ORDER BY s.id DESC`,
      [orderId]
    );
  } else {
    // Customers ONLY see approved official selling prices (never actual purchase cost or profit)
    submissions = await db.query(
      `SELECT id, order_id, order_item_id, product_name, category_name, image_url,
              quantity_purchased, unit, final_selling_price, review_status
       FROM agent_purchase_submissions
       WHERE order_id = ? AND review_status = 'APPROVED'
       ORDER BY id ASC`,
      [orderId]
    );
  }

  let whatsappLogs = [];
  if (role === 'ADMIN') {
    whatsappLogs = await db.query(
      'SELECT * FROM whatsapp_logs WHERE order_id = ? ORDER BY id DESC',
      [orderId]
    );
  }

  // Strip internal cost/profit fields from Customer view
  if (role === 'CUSTOMER') {
    delete order.actual_purchase_cost;
    delete order.gross_profit;
  }

  return {
    order,
    items,
    submissions,
    substitutions,
    history,
    whatsappLogs,
  };
}

// POST /api/orders — Customer submits an order
router.post('/', authenticate, authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const { items, delivery_address, customer_phone, special_instructions = '' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Please add at least one product to your order.' });
    }
    if (!delivery_address || !String(delivery_address).trim()) {
      return res.status(400).json({ error: 'Delivery address is required.' });
    }
    if (!customer_phone || !String(customer_phone).trim()) {
      return res.status(400).json({ error: 'Phone number is required.' });
    }

    const feeRow = await db.queryOne('SELECT setting_value FROM settings WHERE setting_key = ?', ['delivery_fee']);
    const deliveryFee = Number(feeRow?.setting_value) || env.DEFAULT_DELIVERY_FEE;

    let estimatedSubtotal = 0;
    const normalizedItems = [];

    for (const raw of items) {
      const qty = sanitizePositiveNumber(raw.quantity, 0);
      if (qty <= 0) continue;

      let product = null;
      if (raw.product_id) {
        product = await db.queryOne(
          `SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
          [Number(raw.product_id)]
        );
      }
      const productName = (raw.product_name || product?.name || '').trim();
      if (!productName) continue;

      const unitPrice = product ? Number(product.estimated_price) : sanitizePositiveNumber(raw.estimated_unit_price, 0);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      estimatedSubtotal += lineTotal;

      normalizedItems.push({
        product_id: product ? product.id : null,
        product_name: productName,
        category_name: raw.category_name || product?.category_name || 'General',
        quantity: qty,
        unit: String(raw.unit || product?.unit || 'kg').trim(),
        estimated_unit_price: unitPrice,
        estimated_line_total: lineTotal,
        notes: String(raw.notes || '').trim() || null,
      });
    }

    if (normalizedItems.length === 0) {
      return res.status(400).json({ error: 'No valid order items provided.' });
    }

    estimatedSubtotal = Math.round(estimatedSubtotal * 100) / 100;
    const estimatedTotal = Math.round((estimatedSubtotal + deliveryFee) * 100) / 100;

    // Create order with temporary ref then update to #NH0000X
    const tempRef = `TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const insertRes = await db.execute(
      `INSERT INTO orders (
        order_ref, customer_id, status, delivery_address, customer_phone,
        special_instructions, estimated_subtotal, delivery_fee, estimated_total,
        final_subtotal, final_total
      ) VALUES (?, ?, 'ORDER_RECEIVED', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tempRef,
        req.user.id,
        String(delivery_address).trim(),
        String(customer_phone).trim(),
        String(special_instructions || '').trim() || null,
        estimatedSubtotal,
        deliveryFee,
        estimatedTotal,
        estimatedSubtotal,
        estimatedTotal,
      ]
    );

    const orderId = insertRes.insertId;
    const orderRef = formatOrderRef(orderId);
    await db.execute('UPDATE orders SET order_ref = ? WHERE id = ?', [orderRef, orderId]);

    for (const item of normalizedItems) {
      await db.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name, category_name, quantity, unit,
          estimated_unit_price, estimated_line_total, final_unit_price, final_line_total, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.product_name,
          item.category_name,
          item.quantity,
          item.unit,
          item.estimated_unit_price,
          item.estimated_line_total,
          item.estimated_unit_price,
          item.estimated_line_total,
          item.notes,
        ]
      );
    }

    const confirmationMessage = 'Your order has been received successfully. Please wait while our team prepares your order.';
    await addStatusHistory(orderId, 'ORDER_RECEIVED', req.user, confirmationMessage);

    // In-app notifications
    await notifyRole('ADMIN', {
      title: `New Order ${orderRef} Received`,
      message: `${req.user.full_name} placed an order of ${normalizedItems.length} item(s) totaling ${Math.round(estimatedTotal).toLocaleString()} RWF.`,
      type: 'ORDER',
      link: `/admin/orders/${orderId}`,
    });
    await createNotification({
      userId: req.user.id,
      title: `Order ${orderRef} Confirmed`,
      message: confirmationMessage,
      type: 'ORDER',
      link: `/customer/orders/${orderId}`,
    });

    await logActivity({
      userId: req.user.id,
      role: 'CUSTOMER',
      action: 'ORDER_CREATED',
      entityType: 'ORDER',
      entityId: orderId,
      description: `Placed order ${orderRef} (${Math.round(estimatedTotal).toLocaleString()} RWF estimated)`,
    });

    const createdOrder = await db.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);

    // Automated WhatsApp Notification to Company Admin Number (non-blocking error handling)
    let whatsappStatus = 'SIMULATED';
    try {
      const wa = await notifyAdminNewOrder({
        order: createdOrder,
        customerName: req.user.full_name,
        items: normalizedItems,
      });
      whatsappStatus = wa.deliveryStatus;
    } catch (err) {
      console.warn('[WhatsApp] Admin new order alert error:', err.message);
    }

    const hydrated = await hydrateOrder(orderId, 'CUSTOMER');
    res.status(201).json({
      message: confirmationMessage,
      whatsappStatus,
      ...hydrated,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/my — Customer order history
router.get('/my', authenticate, authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const orders = await db.query(
      `SELECT o.id, o.order_ref, o.status, o.delivery_address, o.customer_phone,
              o.estimated_subtotal, o.delivery_fee, o.estimated_total,
              o.final_subtotal, o.final_total, o.customer_confirmed_at, o.created_at, o.updated_at,
              ag.full_name AS agent_name,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
              (SELECT COUNT(*) FROM substitutions s WHERE s.order_id = o.id AND s.customer_status = 'PENDING') AS pending_substitutions
       FROM orders o
       LEFT JOIN users ag ON ag.id = o.assigned_agent_id
       WHERE o.customer_id = ?
       ORDER BY o.id DESC`,
      [req.user.id]
    );
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id — Role-checked order detail
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const basic = await db.queryOne('SELECT id, customer_id, assigned_agent_id FROM orders WHERE id = ?', [id]);
    if (!basic) return res.status(404).json({ error: 'Order not found.' });

    if (req.user.role === 'CUSTOMER' && basic.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only view your own orders.' });
    }
    if (req.user.role === 'AGENT' && basic.assigned_agent_id !== null && basic.assigned_agent_id !== req.user.id) {
      return res.status(403).json({ error: 'This order is assigned to another agent.' });
    }

    const hydrated = await hydrateOrder(id, req.user.role);
    res.json(hydrated);
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/confirm-price — Customer confirms final price before delivery
router.post('/:id/confirm-price', authenticate, authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [id, req.user.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status !== 'AWAITING_CUSTOMER_CONFIRMATION' && order.status !== 'PRICE_CONFIRMED') {
      return res.status(400).json({ error: 'This order is not currently awaiting price confirmation.' });
    }

    await db.execute(
      `UPDATE orders SET status = 'ORDER_BEING_PREPARED', customer_confirmed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
    await addStatusHistory(id, 'ORDER_BEING_PREPARED', req.user, 'Customer approved the final order price. Order moved to preparation.');

    await notifyRole('ADMIN', {
      title: `Final Price Confirmed — ${order.order_ref}`,
      message: `${req.user.full_name} approved the final total of ${Math.round(order.final_total).toLocaleString()} RWF.`,
      type: 'ORDER',
      link: `/admin/orders/${id}`,
    });
    if (order.assigned_agent_id) {
      await createNotification({
        userId: order.assigned_agent_id,
        title: `Proceed with Order ${order.order_ref}`,
        message: 'Customer confirmed the final price. Please prepare the order for delivery.',
        type: 'ORDER',
        link: `/agent/orders/${id}`,
      });
    }

    await logActivity({
      userId: req.user.id,
      role: 'CUSTOMER',
      action: 'PRICE_CONFIRMED_BY_CUSTOMER',
      entityType: 'ORDER',
      entityId: id,
      description: `Customer confirmed final price for ${order.order_ref}`,
    });

    const hydrated = await hydrateOrder(id, 'CUSTOMER');
    res.json({ message: 'Final price confirmed! Our team is now preparing your order.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/cancel — Customer cancels while still early
router.post('/:id/cancel', authenticate, authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await db.queryOne('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [id, req.user.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const cancellable = ['ORDER_RECEIVED', 'ORDER_UNDER_REVIEW', 'AWAITING_CUSTOMER_CONFIRMATION'];
    if (!cancellable.includes(order.status)) {
      return res.status(400).json({ error: `Cannot cancel order in status "${ORDER_STATUS_LABELS[order.status] || order.status}".` });
    }
    const reason = String(req.body?.reason || 'Cancelled by customer.').trim();
    await db.execute(`UPDATE orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    await addStatusHistory(id, 'CANCELLED', req.user, reason);

    await notifyRole('ADMIN', {
      title: `Order ${order.order_ref} Cancelled`,
      message: `${req.user.full_name} cancelled order ${order.order_ref}. Reason: ${reason}`,
      type: 'ORDER',
      link: `/admin/orders/${id}`,
    });
    const updatedOrder = await db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    await notifyCustomerStatusChange({ order: updatedOrder, status: 'CANCELLED', note: reason }).catch(() => {});

    const hydrated = await hydrateOrder(id, 'CUSTOMER');
    res.json({ message: 'Order cancelled.', ...hydrated });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/substitutions/:subId/respond — Customer approves/rejects substitution
router.post('/:id/substitutions/:subId/respond', authenticate, authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const subId = Number(req.params.subId);
    const { decision, note = '' } = req.body || {};
    if (!['APPROVED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be APPROVED or REJECTED.' });
    }

    const order = await db.queryOne('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [orderId, req.user.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const sub = await db.queryOne('SELECT * FROM substitutions WHERE id = ? AND order_id = ?', [subId, orderId]);
    if (!sub) return res.status(404).json({ error: 'Substitution request not found.' });

    await db.execute(
      `UPDATE substitutions SET customer_status = ?, customer_response_note = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [decision, String(note || '').trim() || null, subId]
    );
    await db.execute(
      'UPDATE order_items SET availability_status = ? WHERE id = ?',
      [decision === 'APPROVED' ? 'SUBSTITUTION_APPROVED' : 'SUBSTITUTION_REJECTED', sub.order_item_id]
    );

    const statusWord = decision === 'APPROVED' ? 'approved' : 'rejected';
    await createNotification({
      userId: sub.agent_id,
      title: `Substitution ${statusWord} — ${order.order_ref}`,
      message: `${req.user.full_name} ${statusWord} replacing "${sub.original_product_name}" with "${sub.suggested_product_name}".`,
      type: 'SUBSTITUTION',
      link: `/agent/orders/${orderId}`,
    });
    await notifyRole('ADMIN', {
      title: `Substitution ${statusWord} — ${order.order_ref}`,
      message: `Customer ${statusWord} substituting ${sub.original_product_name} with ${sub.suggested_product_name}.`,
      type: 'SUBSTITUTION',
      link: `/admin/orders/${orderId}`,
    });

    const hydrated = await hydrateOrder(orderId, 'CUSTOMER');
    res.json({ message: `Substitution ${statusWord}.`, ...hydrated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.hydrateOrder = hydrateOrder;
