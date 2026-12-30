import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Button, Box, Table, TableHead, TableRow,
  TableCell, TableBody, TableContainer, Alert, Divider, Chip, CircularProgress,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { CUSTOMER_NAV } from './CustomerDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import OrderTimeline from '../../components/OrderTimeline';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDateTime } from '../../utils/constants';

export default function CustomerOrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setData(res.data);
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

  const handleConfirmPrice = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/orders/${id}/confirm-price`);
      setData(res.data);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setBusy(true);
    try {
      const res = await api.post(`/orders/${id}/cancel`, { reason: 'Cancelled by customer from dashboard.' });
      setData(res.data);
      showToast('Order cancelled.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubstitution = async (subId, decision) => {
    setBusy(true);
    try {
      const res = await api.post(`/orders/${id}/substitutions/${subId}/respond`, { decision });
      setData(res.data);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Order Details" roleLabel="CUSTOMER PORTAL" navItems={CUSTOMER_NAV}>
        <Box p={6} textAlign="center"><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  if (!data?.order) {
    return (
      <DashboardLayout title="Order Not Found" roleLabel="CUSTOMER PORTAL" navItems={CUSTOMER_NAV}>
        <Button component={Link} to="/customer/orders" startIcon={<ArrowBackIcon />}>Back to Orders</Button>
      </DashboardLayout>
    );
  }

  const { order, items, substitutions, history } = data;
  const canCancel = ['ORDER_RECEIVED', 'ORDER_UNDER_REVIEW'].includes(order.status);

  return (
    <DashboardLayout
      title={`Order ${order.order_ref}`}
      subtitle={`Placed on ${formatDateTime(order.created_at)}`}
      roleLabel="CUSTOMER PORTAL"
      navItems={CUSTOMER_NAV}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Button component={Link} to="/customer/orders" startIcon={<ArrowBackIcon />} variant="outlined" size="small">
          Back to My Orders
        </Button>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <OrderStatusChip status={order.status} size="medium" />
          {canCancel && (
            <Button size="small" color="error" variant="outlined" disabled={busy} onClick={handleCancel}>
              Cancel Order
            </Button>
          )}
        </Stack>
      </Stack>

      {order.status === 'ORDER_RECEIVED' && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 3 }}>
          Your order has been received successfully. Please wait while our team prepares your order.
        </Alert>
      )}

      {/* Pending Substitutions */}
      {substitutions.filter((s) => s.customer_status === 'PENDING').map((sub) => (
        <Alert
          key={sub.id}
          severity="info"
          icon={<SwapHorizIcon />}
          sx={{ mb: 2.5, borderRadius: 3 }}
        >
          <Typography variant="subtitle2" fontWeight={700}>
            Substitution Suggested: “{sub.original_product_name}” is unavailable
          </Typography>
          <Typography variant="body2" mb={1.5}>
            Our agent suggests <strong>{sub.suggested_product_name}</strong> ({sub.suggested_quantity} {sub.suggested_unit}, est. {formatRWF(sub.estimated_price)}/{sub.suggested_unit}).
            {sub.reason ? ` Reason: ${sub.reason}` : ''}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="contained" color="primary" disabled={busy} onClick={() => handleSubstitution(sub.id, 'APPROVED')}>
              Approve Substitute
            </Button>
            <Button size="small" variant="outlined" color="error" disabled={busy} onClick={() => handleSubstitution(sub.id, 'REJECTED')}>
              Reject (Skip Item)
            </Button>
          </Stack>
        </Alert>
      ))}

      <Grid container spacing={3}>
        <Grid item xs={12} lg={7}>
          {/* Requested Items */}
          <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={2}>Requested Products</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Product</strong></TableCell>
                    <TableCell><strong>Qty</strong></TableCell>
                    <TableCell><strong>Unit Price</strong></TableCell>
                    <TableCell><strong>Line Total</strong></TableCell>
                    <TableCell align="right"><strong>Availability</strong></TableCell>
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
                        <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>
                          {lineTotal > 0 ? formatRWF(lineTotal) : '—'}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            label={it.availability_status.replace(/_/g, ' ')}
                            size="small"
                            sx={{ fontSize: '0.68rem' }}
                            color={it.availability_status === 'AVAILABLE' || it.availability_status === 'SUBSTITUTION_APPROVED' ? 'success' : 'warning'}
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Price Summary & Delivery Info */}
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" fontWeight={700} color="primary.main" mb={1}>
                  Delivery Details
                </Typography>
                <Typography variant="body2"><strong>Address:</strong> {order.delivery_address}</Typography>
                <Typography variant="body2"><strong>Phone:</strong> {order.customer_phone}</Typography>
                {order.agent_name && <Typography variant="body2"><strong>Shopping Agent:</strong> {order.agent_name}</Typography>}
                {order.special_instructions && (
                  <Typography variant="body2" mt={1}><strong>Instructions:</strong> {order.special_instructions}</Typography>
                )}
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" fontWeight={700} color="primary.main" mb={1}>
                  Order Totals
                </Typography>
                <Stack spacing={0.75}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Subtotal:</Typography>
                    <Typography variant="body2">{formatRWF(Number(order.final_subtotal) > 0 ? order.final_subtotal : order.estimated_subtotal)}</Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Delivery Fee:</Typography>
                    <Typography variant="body2">{formatRWF(order.delivery_fee)}</Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                      Order Total:
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="warning.main">
                      {formatRWF(Number(order.final_total) > 0 ? order.final_total : order.estimated_total)}
                    </Typography>
                  </Stack>
                </Stack>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={5}>
          <OrderTimeline currentStatus={order.status} history={history} />
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
