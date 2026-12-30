import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Button, Typography, Stack, Chip,
} from '@mui/material';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { CUSTOMER_NAV } from './CustomerDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDate } from '../../utils/constants';

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('ALL');

  const loadOrders = useCallback(() => {
    api.get('/orders/my').then((r) => setOrders(r.data.orders || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useLiveUpdates(['orders'], loadOrders);

  const filtered = orders.filter((o) => {
    if (filter === 'ACTIVE') return !['DELIVERED', 'CANCELLED'].includes(o.status);
    if (filter === 'DELIVERED') return o.status === 'DELIVERED';
    if (filter === 'CANCELLED') return o.status === 'CANCELLED';
    return true;
  });

  return (
    <DashboardLayout
      title="My Orders"
      subtitle="Order history and real-time delivery status"
      roleLabel="CUSTOMER PORTAL"
      navItems={CUSTOMER_NAV}
    >
      <Stack direction="row" spacing={1} mb={2.5} flexWrap="wrap" useFlexGap>
        {['ALL', 'ACTIVE', 'DELIVERED', 'CANCELLED'].map((f) => (
          <Chip
            key={f}
            label={f === 'ALL' ? 'All Orders' : f.charAt(0) + f.slice(1).toLowerCase()}
            clickable
            color={filter === f ? 'primary' : 'default'}
            onClick={() => setFilter(f)}
          />
        ))}
      </Stack>

      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Order #</strong></TableCell>
                <TableCell><strong>Date</strong></TableCell>
                <TableCell><strong>Address</strong></TableCell>
                <TableCell><strong>Items</strong></TableCell>
                <TableCell><strong>Total</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="right"><strong>Details</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">No orders found in this filter.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((o) => (
                  <TableRow key={o.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                    <TableCell>{formatDate(o.created_at)}</TableCell>
                    <TableCell>{o.delivery_address}</TableCell>
                    <TableCell>{o.item_count}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>
                      {formatRWF(Number(o.final_total) > 0 ? o.final_total : o.estimated_total)}
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.5} alignItems="flex-start">
                        <OrderStatusChip status={o.status} />
                        {Number(o.pending_substitutions) > 0 && (
                          <Chip label={`${o.pending_substitutions} Substitution Pending`} size="small" color="warning" sx={{ height: 20, fontSize: '0.68rem' }} />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Button component={Link} to={`/customer/orders/${o.id}`} variant="outlined" size="small">
                        View &amp; Track
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </DashboardLayout>
  );
}
