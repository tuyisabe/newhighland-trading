import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Button, Box, Avatar, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, Alert,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { OrderStatusChip } from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDate } from '../../utils/constants';

export const CUSTOMER_NAV = [
  { label: 'Overview', to: '/customer', exact: true, icon: <DashboardOutlinedIcon /> },
  { label: 'My Orders', to: '/customer/orders', icon: <ReceiptLongOutlinedIcon /> },
  { label: 'Shopping Lists', to: '/customer/lists', icon: <PlaylistAddCheckOutlinedIcon /> },
  { label: 'My Profile', to: '/customer/profile', icon: <PersonOutlineIcon /> },
];

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [lists, setLists] = useState([]);

  const loadData = useCallback(() => {
    Promise.all([api.get('/orders/my'), api.get('/shopping-lists')])
      .then(([oRes, lRes]) => {
        setOrders(oRes.data.orders || []);
        setLists(lRes.data.lists || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useLiveUpdates(['orders', 'lists'], loadData);

  const activeOrders = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status));
  const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
  const pendingSubs = orders.reduce((s, o) => s + Number(o.pending_substitutions || 0), 0);

  return (
    <DashboardLayout
      title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Customer'}`}
      subtitle="Track orders and manage your shopping lists"
      roleLabel="CUSTOMER PORTAL"
      navItems={CUSTOMER_NAV}
    >
      {pendingSubs > 0 && (
        <Alert severity="warning" icon={<PriorityHighIcon />} sx={{ mb: 3, borderRadius: 3 }}>
          {`You have ${pendingSubs} product substitution suggestion(s) waiting for your approval.`}
        </Alert>
      )}

      <Grid container spacing={2.5} mb={4}>
        {[
          { label: 'Total Orders', value: orders.length, icon: <ShoppingBagOutlinedIcon />, color: '#1B4332' },
          { label: 'Active Orders', value: activeOrders.length, icon: <LocalShippingOutlinedIcon />, color: '#E76F51' },
          { label: 'Delivered', value: deliveredOrders.length, icon: <CheckCircleOutlineIcon />, color: '#2D6A4F' },
          { label: 'Saved Lists', value: lists.length, icon: <PlaylistAddCheckOutlinedIcon />, color: '#F48C06' },
        ].map((card) => (
          <Grid item xs={6} md={3} key={card.label}>
            <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>{card.label}</Typography>
                  <Typography variant="h4" fontWeight={800} color="primary.main" mt={0.5}>{card.value}</Typography>
                </Box>
                <Avatar sx={{ bgcolor: `${card.color}18`, color: card.color, width: 46, height: 46 }}>
                  {card.icon}
                </Avatar>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
          <Typography variant="h6" color="primary.main">Recent Orders</Typography>
          <Stack direction="row" spacing={1}>
            <Button component={Link} to="/shop" variant="contained" color="warning" size="small">
              New Order
            </Button>
            <Button component={Link} to="/customer/orders" size="small">
              View All
            </Button>
          </Stack>
        </Stack>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Order Ref</strong></TableCell>
                <TableCell><strong>Date</strong></TableCell>
                <TableCell><strong>Items</strong></TableCell>
                <TableCell><strong>Total</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="right"><strong>Action</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    You haven&apos;t placed any orders yet. Start shopping fresh produce today!
                  </TableCell>
                </TableRow>
              ) : (
                orders.slice(0, 6).map((o) => (
                  <TableRow key={o.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                    <TableCell>{formatDate(o.created_at)}</TableCell>
                    <TableCell>{o.item_count}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {formatRWF(Number(o.final_total) > 0 ? o.final_total : o.estimated_total)}
                    </TableCell>
                    <TableCell><OrderStatusChip status={o.status} /></TableCell>
                    <TableCell align="right">
                      <Button component={Link} to={`/customer/orders/${o.id}`} size="small" variant="outlined">
                        Track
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
