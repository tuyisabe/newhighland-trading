const db = require('../config/db');

async function recalculateOrderFinancials(orderId) {
  const order = await db.queryOne('SELECT id, delivery_fee FROM orders WHERE id = ?', [orderId]);
  if (!order) return null;

  const submissions = await db.query(
    'SELECT actual_purchase_price, quantity_purchased, final_selling_price, review_status FROM agent_purchase_submissions WHERE order_id = ?',
    [orderId]
  );

  let actualPurchaseCost = 0;
  let finalSubtotal = 0;

  for (const sub of submissions) {
    const qty = Number(sub.quantity_purchased) || 0;
    const costPrice = Number(sub.actual_purchase_price) || 0;
    const sellPrice = Number(sub.final_selling_price) || 0;

    if (sub.review_status !== 'REJECTED') {
      actualPurchaseCost += qty * costPrice;
    }
    if (sub.review_status === 'APPROVED' && sellPrice > 0) {
      finalSubtotal += qty * sellPrice;
    }
  }

  actualPurchaseCost = Math.round(actualPurchaseCost * 100) / 100;
  finalSubtotal = Math.round(finalSubtotal * 100) / 100;
  const deliveryFee = Number(order.delivery_fee) || 0;
  const finalTotal = finalSubtotal > 0 ? Math.round((finalSubtotal + deliveryFee) * 100) / 100 : 0;
  const grossProfit = finalSubtotal > 0 ? Math.round((finalSubtotal - actualPurchaseCost) * 100) / 100 : 0;

  await db.execute(
    `UPDATE orders
     SET actual_purchase_cost = ?, final_subtotal = ?, final_total = ?, gross_profit = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [actualPurchaseCost, finalSubtotal, finalTotal, grossProfit, orderId]
  );

  return { actualPurchaseCost, finalSubtotal, deliveryFee, finalTotal, grossProfit };
}

async function addStatusHistory(orderId, status, user, note = '') {
  await db.execute(
    'INSERT INTO order_status_history (order_id, status, changed_by_user_id, changed_by_role, note) VALUES (?, ?, ?, ?, ?)',
    [orderId, status, user?.id || null, user?.role || 'SYSTEM', note]
  );
}

module.exports = { recalculateOrderFinancials, addStatusHistory };
