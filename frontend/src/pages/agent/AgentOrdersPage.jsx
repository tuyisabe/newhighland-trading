import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Button, Stack, Chip, Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { AGENT_NAV } from './AgentDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDate } from '../../utils/constants';

export default function AgentOrdersPage() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [orders, setOrders] = useState([]);

  const loadOrders = useCallback(() => {
    api.get('/agent/orders', { params: { filter } })
      .then((r) => setOrders(r.data.orders || []))
      .catch(() => {});
  }, [filter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useLiveUpdates(['orders'], loadOrders);

  const handleAccept = async (orderId) => {
    try {
      const { data } = await api.post(`/agent/orders/${orderId}/accept`);
      showToast(data.message);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <DashboardLayout
      title="Agent Orders Queue"
      subtitle="View incoming customer orders and manage your assigned orders"
      roleLabel="AGENT WORKSPACE"
      navItems={AGENT_NAV}
    >
      <Stack direction="row" spacing={1} mb={2.5} flexWrap="wrap" useFlexGap>
        {[
          { key: 'all', label: 'All Visible' },
          { key: 'unassigned', label: 'Incoming Unassigned' },
          { key: 'pending', label: 'Pending' },
          { key: 'processing', label: 'In Progress' },
          { key: 'completed', label: 'Completed' },
        ].map((tab) => (
          <Chip
            key={tab.key}
            label={tab.label}
            clickable
            color={filter === tab.key ? 'primary' : 'default'}
            onClick={() => setFilter(tab.key)}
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
                <TableCell><strong>Customer</strong></TableCell>
                <TableCell><strong>Address</strong></TableCell>
                <TableCell><strong>Items</strong></TableCell>
                <TableCell><strong>Est. Total</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="right"><strong>Action</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">No orders found in this queue.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((o) => (
                  <TableRow key={o.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                    <TableCell>{formatDate(o.created_at)}</TableCell>
                    <TableCell>{o.customer_name}</TableCell>
                    <TableCell>{o.delivery_address}</TableCell>
                    <TableCell>{o.item_count} ({o.submission_count} logged)</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{formatRWF(o.estimated_total)}</TableCell>
                    <TableCell><OrderStatusChip status={o.status} /></TableCell>
                    <TableCell align="right">
                      {!o.assigned_agent_id ? (
                        <Button size="small" variant="contained" color="warning" onClick={() => handleAccept(o.id)}>
                          Accept Order
                        </Button>
                      ) : ['DELIVERED', 'CANCELLED'].includes(o.status) ? (
                        <Button component={Link} to={`/agent/orders/${o.id}`} size="small" variant="outlined" color="primary">
                          View Details
                        </Button>
                      ) : (
                        <Button component={Link} to={`/agent/orders/${o.id}`} size="small" variant="contained" color="primary">
                          Process
                        </Button>
                      )}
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
