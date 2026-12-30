export const ORDER_STEPS = [
  { key: 'ORDER_RECEIVED', label: 'Order Received' },
  { key: 'ORDER_UNDER_REVIEW', label: 'Order Under Review' },
  { key: 'SHOPPING_IN_PROGRESS', label: 'Shopping in Progress' },
  { key: 'ORDER_BEING_PREPARED', label: 'Order Being Prepared' },
  { key: 'READY_FOR_DELIVERY', label: 'Ready for Delivery' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export const ORDER_STATUS_META = {
  ORDER_RECEIVED: { label: 'Order Received', color: 'info', bg: '#E6F4FA', text: '#0B5E7D' },
  ORDER_UNDER_REVIEW: { label: 'Order Under Review', color: 'warning', bg: '#FEF3E2', text: '#9A5B00' },
  SHOPPING_IN_PROGRESS: { label: 'Shopping in Progress', color: 'secondary', bg: '#E8F5EE', text: '#1B4332' },
  PRICE_CONFIRMED: { label: 'Price Confirmed', color: 'primary', bg: '#E4F0EA', text: '#1B4332' },
  AWAITING_CUSTOMER_CONFIRMATION: { label: 'Awaiting Customer Confirmation', color: 'warning', bg: '#FCEBE6', text: '#B84426' },
  ORDER_BEING_PREPARED: { label: 'Order Being Prepared', color: 'secondary', bg: '#E6F4EC', text: '#2D6A4F' },
  READY_FOR_DELIVERY: { label: 'Ready for Delivery', color: 'info', bg: '#E6F4FA', text: '#0B5E7D' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', color: 'warning', bg: '#FFF2DC', text: '#A85C00' },
  DELIVERED: { label: 'Delivered', color: 'success', bg: '#DCFCE7', text: '#166534' },
  CANCELLED: { label: 'Cancelled', color: 'error', bg: '#FEE2E2', text: '#991B1B' },
};

export const REVIEW_STATUS_META = {
  PENDING_ADMIN_REVIEW: { label: 'Pending Admin Review', bg: '#FEF3E2', text: '#9A5B00' },
  APPROVED: { label: 'Approved', bg: '#DCFCE7', text: '#166534' },
  REJECTED: { label: 'Rejected', bg: '#FEE2E2', text: '#991B1B' },
  REQUIRES_CORRECTION: { label: 'Requires Correction', bg: '#FCEBE6', text: '#B84426' },
};

export const UNITS = ['kg', 'grams', 'pieces', 'bunches', 'trays', 'packs', 'liters'];

export const AGENT_STATUS_OPTIONS = [
  { value: 'ORDER_UNDER_REVIEW', label: 'Order Under Review' },
  { value: 'SHOPPING_IN_PROGRESS', label: 'Shopping in Progress' },
  { value: 'ORDER_BEING_PREPARED', label: 'Order Being Prepared' },
  { value: 'READY_FOR_DELIVERY', label: 'Ready for Delivery' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
];

export const ALL_STATUS_OPTIONS = [
  ...ORDER_STEPS.map((s) => ({ value: s.key, label: s.label })),
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function formatRWF(amount) {
  const num = Number(amount) || 0;
  return `${Math.round(num).toLocaleString('en-US')} RWF`;
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const normalized = String(dateStr).includes('T') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const normalized = String(dateStr).includes('T') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', { dateStyle: 'medium' });
}

export function getDashboardPath(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'AGENT') return '/agent';
  return '/customer';
}
