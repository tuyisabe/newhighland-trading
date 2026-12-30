import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Avatar, Box, Button, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, List, ListItem, ListItemText,
  Divider, Chip, Alert,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import MarkEmailUnreadOutlinedIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { OrderStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDateTime } from '../../utils/constants';

export const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', exact: true, icon: <DashboardOutlinedIcon /> },
  { label: 'Orders & Pricing', to: '/admin/orders', icon: <ReceiptLongOutlinedIcon /> },
  { label: 'Products', to: '/admin/products', icon: <Inventory2OutlinedIcon /> },
  { label: 'Users & Agents', to: '/admin/users', icon: <PeopleOutlineIcon /> },
  { label: 'WhatsApp & Messages', to: '/admin/messages', icon: <MarkEmailUnreadOutlinedIcon /> },
];

const PIE_COLORS = ['#1B4332', '#40916C', '#E76F51', '#F48C06', '#2D6A4F', '#52B788'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  const loadDashboard = useCallback(() => {
    api.get('/admin/dashboard').then((r) => setData(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useLiveUpdates(['orders', 'products', 'users'], loadDashboard);

  const s = data?.stats || {};

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Manage products, assign orders to agents or process them directly, and track sales"
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >

      {/* KPI Cards */}
      <Grid container spacing={2.5} mb={4}>
        {[
          { label: 'Total Sales (Approved)', value: formatRWF(s.total_sales), icon: <AttachMoneyIcon />, color: '#1B4332' },
          { label: 'Gross Profit', value: formatRWF(s.total_profit), icon: <TrendingUpIcon />, color: '#2D6A4F' },
          { label: 'Total Orders', value: s.total_orders || 0, icon: <ReceiptLongOutlinedIcon />, color: '#40916C' },
          { label: 'Pending Orders', value: s.pending_orders || 0, icon: <PendingActionsOutlinedIcon />, color: '#E76F51' },
          { label: 'Completed Orders', value: s.completed_orders || 0, icon: <CheckCircleOutlineIcon />, color: '#166534' },
          { label: 'Total Customers', value: s.total_customers || 0, icon: <PeopleOutlineIcon />, color: '#0B5E7D' },
          { label: 'Active Agents', value: s.total_agents || 0, icon: <SupportAgentOutlinedIcon />, color: '#F48C06' },
          { label: 'Catalog Products', value: s.total_products || 0, icon: <Inventory2OutlinedIcon />, color: '#52635A' },
        ].map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>{card.label}</Typography>
                  <Typography variant="h5" fontWeight={800} color="primary.main" mt={0.5}>
                    {card.value}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: `${card.color}18`, color: card.color, width: 44, height: 44 }}>
                  {card.icon}
                </Avatar>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} lg={7}>
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: 340 }}>
            <Typography variant="h6" color="primary.main" mb={2}>Sales &amp; Gross Profit Trend (RWF)</Typography>
            <ResponsiveContainer width="100%" height="84%">
              <BarChart data={data?.revenueSeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE8" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatRWF(val)} />
                <Legend />
                <Bar dataKey="sales" name="Sales" fill="#1B4332" radius={[6, 6, 0, 0]} />
                <Bar dataKey="profit" name="Gross Profit" fill="#E76F51" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={5}>
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: 340 }}>
            <Typography variant="h6" color="primary.main" mb={2}>Purchased Revenue by Category</Typography>
            <ResponsiveContainer width="100%" height="84%">
              <PieChart>
                <Pie
                  data={data?.categorySales || []}
                  dataKey="revenue"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name }) => name}
                >
                  {(data?.categorySales || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatRWF(val)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Orders & Activities */}
      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" color="primary.main">Recent Orders</Typography>
              <Button component={Link} to="/admin/orders" size="small">View All</Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Order #</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell><strong>Agent</strong></TableCell>
                    <TableCell><strong>Total</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="right"><strong>Review</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data?.recentOrders || []).map((o) => (
                    <TableRow key={o.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                      <TableCell>{o.customer_name}</TableCell>
                      <TableCell>{o.agent_name || <Chip label="Unassigned" size="small" color="warning" variant="outlined" />}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {formatRWF(Number(o.final_total) > 0 ? o.final_total : o.estimated_total)}
                      </TableCell>
                      <TableCell>
                        <OrderStatusChip status={o.status} />
                      </TableCell>
                      <TableCell align="right">
                        {['DELIVERED', 'CANCELLED'].includes(o.status) ? (
                          <Button component={Link} to={`/admin/orders/${o.id}`} size="small" variant="outlined" color="primary">
                            View Details
                          </Button>
                        ) : (
                          <Button component={Link} to={`/admin/orders/${o.id}`} size="small" variant="contained" color="primary">
                            Process
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: '100%' }}>
            <Typography variant="h6" color="primary.main" mb={2}>Recent Activities</Typography>
            <List dense disablePadding>
              {(data?.recentActivities || []).map((a, idx) => (
                <React.Fragment key={a.id}>
                  <ListItem disableGutters>
                    <ListItemText
                      primary={<Typography variant="body2" fontWeight={600}>{a.description}</Typography>}
                      secondary={`${a.role || 'SYSTEM'} · ${formatDateTime(a.created_at)}`}
                    />
                  </ListItem>
                  {idx < data.recentActivities.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
