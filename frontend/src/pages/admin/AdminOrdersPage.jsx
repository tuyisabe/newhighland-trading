import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Button, Stack, TextField, MenuItem, Chip, InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import { OrderStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { ALL_STATUS_OPTIONS, formatRWF, formatDate } from '../../utils/constants';

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [agents, setAgents] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    api.get('/admin/orders', { params: { status, search: search.trim() || undefined } })
      .then((r) => setOrders(r.data.orders || []))
      .catch(() => {});
  }, [status, search]);

  useEffect(() => {
    load();
  }, [load]);

  useLiveUpdates(['orders'], load);

  useEffect(() => {
    api.get('/admin/users', { params: { role: 'AGENT' } })
      .then((r) => setAgents((r.data.users || []).filter((u) => u.is_active)))
      .catch(() => {});
  }, []);

  const handleAssign = async (orderId, agentId) => {
    if (!agentId) return;
    try {
      const { data } = await api.put(`/admin/orders/${orderId}/assign`, { agent_id: Number(agentId) });
      showToast(data.message);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <DashboardLayout
      title="Orders Management"
      subtitle="Assign orders to agents or process and update order status directly"
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >
      <Paper elevation={0} sx={{ p: 2.5, mb: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            fullWidth
            placeholder="Search by order ref, customer, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          />
          <TextField select label="Filter Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 230 }}>
            <MenuItem value="ALL">All Statuses</MenuItem>
            {ALL_STATUS_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Order #</strong></TableCell>
                <TableCell><strong>Date</strong></TableCell>
                <TableCell><strong>Customer</strong></TableCell>
                <TableCell><strong>Assigned Agent</strong></TableCell>
                <TableCell><strong>Order Total</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="right"><strong>Action</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id} hover>
                  <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                  <TableCell>{formatDate(o.created_at)}</TableCell>
                  <TableCell>{o.customer_name}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={o.assigned_agent_id || ''}
                      onChange={(e) => handleAssign(o.id, e.target.value)}
                      sx={{ minWidth: 155 }}
                      displayEmpty
                    >
                      <MenuItem value=""><em>Admin / Unassigned</em></MenuItem>
                      {agents.map((a) => <MenuItem key={a.id} value={a.id}>{a.full_name}</MenuItem>)}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <strong>{formatRWF(Number(o.final_total) > 0 ? o.final_total : o.estimated_total)}</strong>
                  </TableCell>
                  <TableCell>
                    <OrderStatusChip status={o.status} />
                  </TableCell>
                  <TableCell align="right">
                    {['DELIVERED', 'CANCELLED'].includes(o.status) ? (
                      <Button component={Link} to={`/admin/orders/${o.id}`} variant="outlined" color="primary" size="small">
                        View Details
                      </Button>
                    ) : (
                      <Button component={Link} to={`/admin/orders/${o.id}`} variant="contained" color="primary" size="small">
                        Process Order
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </DashboardLayout>
  );
}
