import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Button, TextField, MenuItem, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, Alert, Divider, Box, CircularProgress,
  Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import OrderTimeline from '../../components/OrderTimeline';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { ALL_STATUS_OPTIONS, formatRWF, formatDateTime } from '../../utils/constants';

export default function AdminOrderReviewPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setData(res.data);
      setSelectedAgent(res.data.order.assigned_agent_id || '');
      setOrderStatus(res.data.order.status);
      setDeliveryFee(res.data.order.delivery_fee);
      setAdminNotes(res.data.order.admin_notes || '');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
    api.get('/admin/users', { params: { role: 'AGENT' } })
      .then((r) => setAgents((r.data.users || []).filter((u) => u.is_active)))
      .catch(() => {});
  }, [loadOrder]);

  useLiveUpdates(['orders'], loadOrder);

  const handleAssign = async () => {
    if (!selectedAgent) return;
    try {
      const res = await api.put(`/admin/orders/${id}/assign`, { agent_id: Number(selectedAgent) });
      setData(res.data);
      setOrderStatus(res.data.order.status);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/admin/orders/${id}`, {
        status: orderStatus,
        delivery_fee: deliveryFee,
        admin_notes: adminNotes,
      });
      setData(res.data);
      showToast('Order status and details updated! Customer notified.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Process Order" roleLabel="ADMIN CONTROL CENTER" navItems={ADMIN_NAV}>
        <Box p={6} textAlign="center"><CircularProgress /></Box>
      </DashboardLayout>
    );
  }
  if (!data?.order) return null;

  const { order, items, history, whatsappLogs } = data;
  const subtotal = Number(order.final_subtotal) > 0 ? order.final_subtotal : order.estimated_subtotal;
  const total = Number(order.final_total) > 0 ? order.final_total : order.estimated_total;

  return (
    <DashboardLayout
      title={`Process Order ${order.order_ref}`}
      subtitle={`Customer: ${order.customer_name} · ${formatDateTime(order.created_at)}`}
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} mb={3}>
        <Button component={Link} to="/admin/orders" startIcon={<ArrowBackIcon />} variant="outlined" size="small">
          Back to Orders
        </Button>
        <OrderStatusChip status={order.status} size="medium" />
      </Stack>

      {/* Order Summary Strip */}
      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Products Subtotal', value: formatRWF(subtotal), color: '#1B4332' },
          { label: 'Delivery Fee', value: formatRWF(order.delivery_fee), color: '#40916C' },
          { label: 'Total Customer Payment', value: formatRWF(total), color: '#E76F51' },
          { label: 'Assigned Handler', value: order.agent_name || 'Admin (Direct)', color: '#166534' },
        ].map((box) => (
          <Grid item xs={6} sm={3} key={box.label}>
            <Paper elevation={0} sx={{ p: 2, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 3 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>{box.label}</Typography>
              <Typography variant="h6" fontWeight={800} sx={{ color: box.color, mt: 0.3 }}>{box.value}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          {/* Customer Order Items */}
          <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={1.5}>Customer Order Items</Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              <strong>Phone:</strong> {order.customer_phone} · <strong>Address:</strong> {order.delivery_address}
              {order.special_instructions ? ` · Instructions: "${order.special_instructions}"` : ''}
            </Typography>
            {order.agent_notes && (
              <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
                <strong>Agent Note:</strong> {order.agent_notes}
              </Alert>
            )}
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Product</strong></TableCell>
                    <TableCell><strong>Qty</strong></TableCell>
                    <TableCell><strong>Unit Price</strong></TableCell>
                    <TableCell><strong>Line Total</strong></TableCell>
                    <TableCell><strong>Availability</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((it) => {
                    const unitPrice = Number(it.final_unit_price) || Number(it.estimated_unit_price) || 0;
                    const lineTotal = Number(it.final_line_total) || Number(it.estimated_line_total) || unitPrice * Number(it.quantity);
                    return (
                      <TableRow key={it.id}>
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight={600}>{it.product_name}</Typography>
                          {it.notes && <Typography variant="caption" color="text.secondary">{it.notes}</Typography>}
                        </TableCell>
                        <TableCell>{it.quantity} {it.unit}</TableCell>
                        <TableCell>{unitPrice > 0 ? formatRWF(unitPrice) : '—'}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{lineTotal > 0 ? formatRWF(lineTotal) : '—'}</TableCell>
                        <TableCell>{it.availability_status.replace(/_/g, ' ')}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* WhatsApp Notification Audit Log for this order */}
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={2}>
              <WhatsAppIcon color="secondary" />
              <Typography variant="h6" color="primary.main">WhatsApp Notification Log</Typography>
            </Stack>
            {(whatsappLogs || []).length === 0 ? (
              <Typography variant="body2" color="text.secondary">No WhatsApp messages logged for this order yet.</Typography>
            ) : (
              <Stack spacing={2}>
                {whatsappLogs.map((w) => (
                  <Box key={w.id} sx={{ p: 2, borderRadius: 3, bgcolor: '#F4FAF6', border: '1px solid rgba(64,145,108,0.2)' }}>
                    <Stack direction="row" justifyContent="space-between" mb={1}>
                      <Typography variant="caption" fontWeight={700} color="primary.main">
                        {w.event_type} → {w.recipient_phone}
                      </Typography>
                      <Chip label={w.delivery_status} size="small" color={w.delivery_status === 'SENT' ? 'success' : w.delivery_status === 'FAILED' ? 'error' : 'info'} sx={{ height: 20, fontSize: '0.68rem' }} />
                    </Stack>
                    <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', color: 'text.primary' }}>
                      {w.message_body}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* Right Controls — Assign to Agent OR Process Directly by Admin */}
        <Grid item xs={12} lg={4}>
          <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={0.5}>Process &amp; Assign Order</Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              Assign this order to an agent or update the status yourself so the customer stays updated.
            </Typography>
            <Stack spacing={2}>
              <TextField select fullWidth label="Assign Agent (Optional)" value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)}>
                <MenuItem value="">— Process Directly as Admin —</MenuItem>
                {agents.map((a) => <MenuItem key={a.id} value={a.id}>{a.full_name}</MenuItem>)}
              </TextField>
              <Button variant="outlined" color="primary" onClick={handleAssign} disabled={!selectedAgent}>
                Assign to Selected Agent
              </Button>

              <Divider />
              <TextField select fullWidth label="Order Status" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
                {ALL_STATUS_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
              </TextField>
              <TextField fullWidth type="number" label="Delivery Fee (RWF)" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
              <TextField fullWidth multiline rows={2} label="Admin Notes" value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} />
              <Button variant="contained" color="warning" disabled={saving} onClick={handleSaveOrder}>
                {saving ? 'Updating...' : 'Update Status & Save'}
              </Button>
            </Stack>
          </Paper>

          <OrderTimeline currentStatus={order.status} history={history} />
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
