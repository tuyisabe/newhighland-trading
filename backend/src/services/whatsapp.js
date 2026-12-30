const db = require('../config/db');
const env = require('../config/env');
const { formatMoney, ORDER_STATUS_LABELS } = require('../utils/helpers');

function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

async function getAdminWhatsAppNumber() {
  const row = await db.queryOne('SELECT setting_value FROM settings WHERE setting_key = ?', ['admin_whatsapp']);
  return (row && row.setting_value) || env.ADMIN_WHATSAPP_NUMBER;
}

async function sendWhatsAppMessage({ orderId = null, recipientPhone, eventType, messageBody }) {
  let deliveryStatus = 'SIMULATED';
  let providerResponse = 'WhatsApp Cloud API disabled/not configured — saved to notification log.';

  if (env.WHATSAPP_API_ENABLED && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN) {
    try {
      const endpoint = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: normalizePhone(recipientPhone),
          type: 'text',
          text: { body: messageBody },
        }),
      });
      const data = await response.json();
      if (response.ok) {
        deliveryStatus = 'SENT';
        providerResponse = JSON.stringify(data);
      } else {
        deliveryStatus = 'FAILED';
        providerResponse = JSON.stringify(data);
        console.warn('[WhatsApp] API returned error:', providerResponse);
      }
    } catch (err) {
      deliveryStatus = 'FAILED';
      providerResponse = err.message;
      console.warn('[WhatsApp] Send failed:', err.message);
    }
  } else {
    console.log(`[WhatsApp][SIMULATED] To: ${recipientPhone} | Event: ${eventType}\n${messageBody}`);
  }

  await db.execute(
    `INSERT INTO whatsapp_logs (order_id, recipient_phone, event_type, message_body, delivery_status, provider_response)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [orderId, recipientPhone, eventType, messageBody, deliveryStatus, providerResponse]
  );

  return { deliveryStatus, providerResponse };
}

async function notifyAdminNewOrder({ order, customerName, items }) {
  const adminPhone = await getAdminWhatsAppNumber();
  const productLines = items
    .map((item) => `- ${item.product_name} – ${item.quantity} ${item.unit}`)
    .join('\n');
  const orderTime = new Date(order.created_at || Date.now()).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const messageBody = [
    'NEW ORDER – NEWHIGHLAND SERVICE & TRADING',
    '',
    `Order Number: ${order.order_ref}`,
    '',
    `Customer: ${customerName}`,
    `Phone: ${order.customer_phone}`,
    `Delivery Address: ${order.delivery_address}`,
    `Order Date & Time: ${orderTime}`,
    '',
    'Requested Products:',
    productLines,
    '',
    `Estimated Total: ${formatMoney(order.estimated_total, env.CURRENCY)}`,
    order.special_instructions ? `Instructions: ${order.special_instructions}` : null,
    '',
    'Please log in to the admin dashboard to review this order.',
  ]
    .filter((line) => line !== null)
    .join('\n');

  return sendWhatsAppMessage({
    orderId: order.id,
    recipientPhone: adminPhone,
    eventType: 'NEW_ORDER',
    messageBody,
  });
}

async function notifyCustomerStatusChange({ order, status, note = '' }) {
  const statusLabel = ORDER_STATUS_LABELS[status] || status;
  const lines = [
    'NEWHIGHLAND SERVICE & TRADING — ORDER UPDATE',
    '',
    `Order Number: ${order.order_ref}`,
    `New Status: ${statusLabel}`,
  ];
  if (status === 'AWAITING_CUSTOMER_CONFIRMATION' && Number(order.final_total) > 0) {
    lines.push(`Final Total (incl. delivery): ${formatMoney(order.final_total, env.CURRENCY)}`);
    lines.push('Please log in to review and confirm your final order price before delivery.');
  }
  if (note) lines.push(`Note: ${note}`);
  lines.push('', 'Thank you for shopping with Newhighland Service & Trading.');

  return sendWhatsAppMessage({
    orderId: order.id,
    recipientPhone: order.customer_phone,
    eventType: `STATUS_${status}`,
    messageBody: lines.join('\n'),
  });
}

module.exports = {
  sendWhatsAppMessage,
  notifyAdminNewOrder,
  notifyCustomerStatusChange,
  getAdminWhatsAppNumber,
};
