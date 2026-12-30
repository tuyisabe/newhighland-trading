const ORDER_STATUSES = [
  'ORDER_RECEIVED',
  'ORDER_UNDER_REVIEW',
  'SHOPPING_IN_PROGRESS',
  'PRICE_CONFIRMED',
  'AWAITING_CUSTOMER_CONFIRMATION',
  'ORDER_BEING_PREPARED',
  'READY_FOR_DELIVERY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

const ORDER_STATUS_LABELS = {
  ORDER_RECEIVED: 'Order Received',
  ORDER_UNDER_REVIEW: 'Order Under Review',
  SHOPPING_IN_PROGRESS: 'Shopping in Progress',
  PRICE_CONFIRMED: 'Price Confirmed',
  AWAITING_CUSTOMER_CONFIRMATION: 'Awaiting Customer Confirmation',
  ORDER_BEING_PREPARED: 'Order Being Prepared',
  READY_FOR_DELIVERY: 'Ready for Delivery',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const AGENT_ALLOWED_STATUSES = new Set([
  'ORDER_UNDER_REVIEW',
  'SHOPPING_IN_PROGRESS',
  'ORDER_BEING_PREPARED',
  'READY_FOR_DELIVERY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
]);

const REVIEW_STATUSES = [
  'PENDING_ADMIN_REVIEW',
  'APPROVED',
  'REJECTED',
  'REQUIRES_CORRECTION',
];

const UNITS = ['kg', 'grams', 'pieces', 'bunches', 'trays', 'packs', 'liters'];

function formatOrderRef(id) {
  return `#NH${String(id).padStart(5, '0')}`;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatMoney(amount, currency = 'RWF') {
  const num = Number(amount) || 0;
  return `${Math.round(num).toLocaleString('en-US')} ${currency}`;
}

function sanitizePositiveNumber(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

module.exports = {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  AGENT_ALLOWED_STATUSES,
  REVIEW_STATUSES,
  UNITS,
  formatOrderRef,
  slugify,
  formatMoney,
  sanitizePositiveNumber,
};
