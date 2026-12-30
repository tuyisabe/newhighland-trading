import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Stack, Chip, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Grid,
} from '@mui/material';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { AGENT_NAV } from './AgentDashboard';
import { ReviewStatusChip } from '../../components/StatusChip';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatRWF, UNITS } from '../../utils/constants';

export default function AgentSubmissionsPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState('ALL');
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api.get('/agent/submissions', { params: { status } })
      .then((r) => setRows(r.data.submissions || []))
      .catch(() => {});
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    try {
      await api.put(`/agent/submissions/${editing.id}`, {
        product_name: editing.product_name,
        category_name: editing.category_name,
        actual_purchase_price: editing.actual_purchase_price,
        quantity_purchased: editing.quantity_purchased,
        unit: editing.unit,
        supplier_name: editing.supplier_name || '',
        agent_notes: editing.agent_notes || '',
      });
      setEditing(null);
      showToast('Updated and resubmitted for admin review!');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <DashboardLayout
      title="My Purchase Submissions"
      subtitle="Track admin review status for every product you purchased"
      roleLabel="AGENT WORKSPACE"
      navItems={AGENT_NAV}
    >
      <Stack direction="row" spacing={1} mb={2.5} flexWrap="wrap" useFlexGap>
        {[
          { key: 'ALL', label: 'All' },
          { key: 'PENDING_ADMIN_REVIEW', label: 'Pending Admin Review' },
          { key: 'APPROVED', label: 'Approved' },
          { key: 'REQUIRES_CORRECTION', label: 'Requires Correction' },
          { key: 'REJECTED', label: 'Rejected' },
        ].map((f) => (
          <Chip key={f.key} label={f.label} clickable color={status === f.key ? 'primary' : 'default'} onClick={() => setStatus(f.key)} />
        ))}
      </Stack>

      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Order #</strong></TableCell>
                <TableCell><strong>Product</strong></TableCell>
                <TableCell><strong>Qty</strong></TableCell>
                <TableCell><strong>Actual Purchase Cost</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Admin Feedback</strong></TableCell>
                <TableCell align="right"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id} hover>
                  <TableCell>
                    <Button component={Link} to={`/agent/orders/${r.order_id}`} size="small">
                      {r.order_ref}
                    </Button>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{r.product_name}</TableCell>
                  <TableCell>{r.quantity_purchased} {r.unit}</TableCell>
                  <TableCell>{formatRWF(r.actual_purchase_price)} / {r.unit}</TableCell>
                  <TableCell><ReviewStatusChip status={r.review_status} /></TableCell>
                  <TableCell>{r.admin_review_notes || '—'}</TableCell>
                  <TableCell align="right">
                    {r.review_status !== 'APPROVED' && (
                      <Button size="small" variant="outlined" color="warning" onClick={() => setEditing({ ...r })}>
                        Edit / Resubmit
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Correct &amp; Resubmit Purchase</DialogTitle>
        {editing && (
          <DialogContent>
            <Grid container spacing={2} mt={0.5}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Product Name" value={editing.product_name} onChange={(e) => setEditing({ ...editing, product_name: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Category" value={editing.category_name} onChange={(e) => setEditing({ ...editing, category_name: e.target.value })}>
                  <MenuItem value="Fruits">Fruits</MenuItem>
                  <MenuItem value="Vegetables">Vegetables</MenuItem>
                  <MenuItem value="Meat">Meat</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField fullWidth type="number" label="Actual Cost (RWF)" value={editing.actual_purchase_price} onChange={(e) => setEditing({ ...editing, actual_purchase_price: e.target.value })} />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField fullWidth type="number" label="Qty" value={editing.quantity_purchased} onChange={(e) => setEditing({ ...editing, quantity_purchased: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField select fullWidth label="Unit" value={editing.unit} onChange={(e) => setEditing({ ...editing, unit: e.target.value })}>
                  {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Supplier Name" value={editing.supplier_name || ''} onChange={(e) => setEditing({ ...editing, supplier_name: e.target.value })} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth multiline rows={2} label="Agent Notes" value={editing.agent_notes || ''} onChange={(e) => setEditing({ ...editing, agent_notes: e.target.value })} />
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleSave}>Resubmit to Admin</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
