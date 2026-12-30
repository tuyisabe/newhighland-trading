import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Button, TextField, MenuItem, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, Divider, Dialog,
  DialogTitle, DialogContent, DialogActions, CircularProgress, Box, Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { AGENT_NAV } from './AgentDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import OrderTimeline from '../../components/OrderTimeline';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { AGENT_STATUS_OPTIONS, UNITS, formatRWF, formatDateTime } from '../../utils/constants';

export default function AgentOrderWorkPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [agentNotes, setAgentNotes] = useState('');

  // Substitution dialog
  const [substItem, setSubstItem] = useState(null);
  const [substForm, setSubstForm] = useState({
    suggested_product_name: '',
    suggested_quantity: '',
    suggested_unit: 'kg',
    estimated_price: '',
    reason: '',
  });

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setData(res.data);
      setNextStatus(res.data.order.status);
      setAgentNotes(res.data.order.agent_notes || '');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useLiveUpdates(['orders'], loadOrder);

  const handleAccept = async () => {
    try {
      const res = await api.post(`/agent/orders/${id}/accept`);
      setData(res.data);
      setNextStatus(res.data.order.status);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateStatus = async () => {
    try {
      const res = await api.put(`/agent/orders/${id}/status`, { status: nextStatus, note: statusNote });
      setData(res.data);
      setStatusNote('');
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendNote = async () => {
    try {
      const res = await api.put(`/agent/orders/${id}/notes`, { agent_notes: agentNotes });
      setData(res.data);
      showToast('Note sent to admin!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendSubstitution = async () => {
    try {
      const res = await api.post(`/agent/orders/${id}/substitutions`, {
        order_item_id: substItem.id,
        ...substForm,
      });
      setData(res.data);
      setSubstItem(null);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Process Order" roleLabel="AGENT WORKSPACE" navItems={AGENT_NAV}>
        <Box p={6} textAlign="center"><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  if (!data?.order) return null;
  const { order, items, history } = data;
  const isAssignedToMe = order.assigned_agent_id === user?.id;
  const subtotal = Number(order.final_subtotal) > 0 ? order.final_subtotal : order.estimated_subtotal;
  const total = Number(order.final_total) > 0 ? order.final_total : order.estimated_total;

  return (
    <DashboardLayout
      title={`Process Order ${order.order_ref}`}
      subtitle={`Customer: ${order.customer_name} · ${formatDateTime(order.created_at)}`}
      roleLabel="AGENT WORKSPACE"
      navItems={AGENT_NAV}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} mb={3}>
        <Button component={Link} to="/agent/orders" startIcon={<ArrowBackIcon />} variant="outlined" size="small">
          Back to Orders
        </Button>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <OrderStatusChip status={order.status} size="medium" />
          {!order.assigned_agent_id && (
            <Button variant="contained" color="warning" onClick={handleAccept}>
              Accept This Order
            </Button>
          )}
        </Stack>
      </Stack>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          {/* Customer Details & Requested Products */}
          <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={1.5}>Customer Order Items</Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              <strong>Phone:</strong> {order.customer_phone} · <strong>Address:</strong> {order.delivery_address}
              {order.special_instructions ? ` · Notes: "${order.special_instructions}"` : ''}
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Product</strong></TableCell>
                    <TableCell><strong>Category</strong></TableCell>
                    <TableCell><strong>Qty</strong></TableCell>
                    <TableCell><strong>Unit Price</strong></TableCell>
                    <TableCell><strong>Line Total</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="right"><strong>Action</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((it) => {
                    const unitPrice = Number(it.final_unit_price) || Number(it.estimated_unit_price) || 0;
                    const lineTotal = Number(it.final_line_total) || Number(it.estimated_line_total) || unitPrice * Number(it.quantity);
                    return (
                      <TableRow key={it.id} hover>
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight={700}>{it.product_name}</Typography>
                          {it.notes && <Typography variant="caption" color="text.secondary">{it.notes}</Typography>}
                        </TableCell>
                        <TableCell>{it.category_name}</TableCell>
                        <TableCell>{it.quantity} {it.unit}</TableCell>
                        <TableCell>{unitPrice > 0 ? formatRWF(unitPrice) : '—'}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{lineTotal > 0 ? formatRWF(lineTotal) : '—'}</TableCell>
                        <TableCell>
                          <Chip label={it.availability_status.replace(/_/g, ' ')} size="small" variant="outlined" sx={{ fontSize: '0.68rem' }} />
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            color="warning"
                            variant="outlined"
                            disabled={!isAssignedToMe}
                            startIcon={<SwapHorizIcon />}
                            onClick={() => {
                              setSubstItem(it);
                              setSubstForm({ suggested_product_name: '', suggested_quantity: it.quantity, suggested_unit: it.unit, estimated_price: '', reason: 'Currently out of stock at market' });
                            }}
                          >
                            Substitute
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <Divider sx={{ my: 2 }} />
            <Stack spacing={0.75} maxWidth={320} ml="auto">
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Subtotal:</Typography>
                <Typography variant="body2" fontWeight={600}>{formatRWF(subtotal)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Delivery Fee:</Typography>
                <Typography variant="body2" fontWeight={600}>{formatRWF(order.delivery_fee)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1" fontWeight={800} color="primary.main">Order Total:</Typography>
                <Typography variant="subtitle1" fontWeight={800} color="warning.main">{formatRWF(total)}</Typography>
              </Stack>
            </Stack>
          </Paper>
        </Grid>

        {/* Right Controls */}
        <Grid item xs={12} lg={4}>
          {isAssignedToMe && (
            <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
              <Typography variant="h6" color="primary.main" mb={2}>Update Order Status</Typography>
              <Stack spacing={2}>
                <TextField
                  select
                  fullWidth
                  label="Status"
                  value={AGENT_STATUS_OPTIONS.some((o) => o.value === nextStatus) ? nextStatus : 'SHOPPING_IN_PROGRESS'}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {AGENT_STATUS_OPTIONS.map((o) => (
                    <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                  ))}
                </TextField>
                <TextField fullWidth label="Status Note (optional)" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
                <Button variant="contained" color="primary" onClick={handleUpdateStatus}>Update Status</Button>
              </Stack>

              <Divider sx={{ my: 2.5 }} />
              <Typography variant="subtitle2" fontWeight={700} color="primary.main" mb={1}>
                Communicate With Admin
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={3}
                placeholder="Share delivery updates or customer requests..."
                value={agentNotes}
                onChange={(e) => setAgentNotes(e.target.value)}
                sx={{ mb: 1.5 }}
              />
              <Button fullWidth variant="outlined" onClick={handleSendNote}>Send Note to Admin</Button>
            </Paper>
          )}
          <OrderTimeline currentStatus={order.status} history={history} />
        </Grid>
      </Grid>

      {/* Substitution Dialog */}
      <Dialog open={Boolean(substItem)} onClose={() => setSubstItem(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Report Unavailable &amp; Suggest Substitute</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Original item: <strong>{substItem?.product_name}</strong> ({substItem?.quantity} {substItem?.unit})
          </Typography>
          <Stack spacing={2}>
            <TextField
              fullWidth
              label="Suggested Alternative Product"
              value={substForm.suggested_product_name}
              onChange={(e) => setSubstForm({ ...substForm, suggested_product_name: e.target.value })}
            />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField fullWidth type="number" label="Suggested Qty" value={substForm.suggested_quantity} onChange={(e) => setSubstForm({ ...substForm, suggested_quantity: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField select fullWidth label="Unit" value={substForm.suggested_unit} onChange={(e) => setSubstForm({ ...substForm, suggested_unit: e.target.value })}>
                  {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                </TextField>
              </Grid>
            </Grid>
            <TextField fullWidth type="number" label="Unit Price (RWF)" value={substForm.estimated_price} onChange={(e) => setSubstForm({ ...substForm, estimated_price: e.target.value })} />
            <TextField fullWidth multiline rows={2} label="Reason / Note to Customer" value={substForm.reason} onChange={(e) => setSubstForm({ ...substForm, reason: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSubstItem(null)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleSendSubstitution}>
            Send Substitution Request
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
