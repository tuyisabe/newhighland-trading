import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Avatar, Box, Button, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, List, ListItem, ListItemText, Divider, Alert,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { OrderStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, formatDateTime } from '../../utils/constants';

export const AGENT_NAV = [
  { label: 'Dashboard', to: '/agent', exact: true, icon: <DashboardOutlinedIcon /> },
  { label: 'Orders Queue', to: '/agent/orders', icon: <AssignmentOutlinedIcon /> },
];

export default function AgentDashboard() {
  const [data, setData] = useState(null);

  const loadDashboard = useCallback(() => {
    api.get('/agent/dashboard').then((r) => setData(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useLiveUpdates(['orders'], loadDashboard);

  const s = data?.stats || {};

  return (
    <DashboardLayout
      title="Agent Dashboard"
      subtitle="Accept assigned orders, prepare items, and update delivery status"
      roleLabel="AGENT WORKSPACE"
      navItems={AGENT_NAV}
    >
      {s.incoming_unassigned > 0 && (
        <Alert
          severity="info"
          sx={{ mb: 3, borderRadius: 3 }}
          action={
            <Button component={Link} to="/agent/orders" size="small" variant="contained" color="primary">
              View Incoming
            </Button>
          }
        >
          There are <strong>{s.incoming_unassigned}</strong> new incoming customer order(s) waiting to be accepted.
        </Alert>
      )}

      <Grid container spacing={2.5} mb={4}>
        {[
          { label: 'Total Assigned', value: s.total_assigned || 0, icon: <AssignmentOutlinedIcon />, color: '#1B4332' },
          { label: 'Pending Orders', value: s.pending_orders || 0, icon: <PendingActionsOutlinedIcon />, color: '#F48C06' },
          { label: 'In Progress', value: s.in_progress_orders || 0, icon: <ShoppingBasketOutlinedIcon />, color: '#E76F51' },
          { label: 'Completed', value: s.completed_orders || 0, icon: <CheckCircleOutlineIcon />, color: '#2D6A4F' },
        ].map((card) => (
          <Grid item xs={6} sm={3} key={card.label}>
            <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>{card.label}</Typography>
                  <Typography variant="h4" fontWeight={800} color="primary.main" mt={0.5}>{card.value}</Typography>
                </Box>
                <Avatar sx={{ bgcolor: `${card.color}18`, color: card.color }}>{card.icon}</Avatar>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" color="primary.main">Assigned Orders</Typography>
              <Button component={Link} to="/agent/orders" size="small">Open Full Queue</Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Order #</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell><strong>Items</strong></TableCell>
                    <TableCell><strong>Order Total</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="right"><strong>Action</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data?.assignedOrders || []).map((o) => (
                    <TableRow key={o.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{o.order_ref}</TableCell>
                      <TableCell>{o.customer_name}</TableCell>
                      <TableCell>{o.item_count}</TableCell>
                      <TableCell>{formatRWF(Number(o.final_total) > 0 ? o.final_total : o.estimated_total)}</TableCell>
                      <TableCell><OrderStatusChip status={o.status} /></TableCell>
                      <TableCell align="right">
                        {['DELIVERED', 'CANCELLED'].includes(o.status) ? (
                          <Button component={Link} to={`/agent/orders/${o.id}`} size="small" variant="outlined" color="primary">
                            View Details
                          </Button>
                        ) : (
                          <Button component={Link} to={`/agent/orders/${o.id}`} size="small" variant="contained" color="primary">
                            Work Order
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!data?.assignedOrders || data.assignedOrders.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                        No assigned orders yet. Check incoming orders to accept one.
                      </TableCell>
                    </TableRow>
                  )}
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
                      secondary={formatDateTime(a.created_at)}
                    />
                  </ListItem>
                  {idx < data.recentActivities.length - 1 && <Divider />}
                </React.Fragment>
              ))}
              {(!data?.recentActivities || data.recentActivities.length === 0) && (
                <Typography variant="body2" color="text.secondary">No recent activity recorded yet.</Typography>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
