import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Button, Stack, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Switch, FormControlLabel,
} from '@mui/material';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import DashboardLayout from '../../components/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatDate } from '../../utils/constants';

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [users, setUsers] = useState([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [newAgent, setNewAgent] = useState({ full_name: '', email: '', phone: '', password: '', address: '' });

  const load = useCallback(() => {
    const params = roleFilter === 'ALL' ? {} : { role: roleFilter };
    api.get('/admin/users', { params }).then((r) => setUsers(r.data.users || [])).catch(() => {});
  }, [roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useLiveUpdates(['users', 'orders'], load);

  const handleToggleActive = async (u) => {
    try {
      await api.put(`/admin/users/${u.id}`, { is_active: !u.is_active });
      showToast(`${u.full_name} ${!u.is_active ? 'activated' : 'deactivated'}.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateAgent = async () => {
    try {
      await api.post('/admin/users/agents', newAgent);
      setNewAgent({ full_name: '', email: '', phone: '', password: '', address: '' });
      setOpenAdd(false);
      showToast('Agent account created successfully!');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <DashboardLayout
      title="Users & Agent Management"
      subtitle="Create purchasing agent accounts and manage customer access"
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} mb={2.5}>
        <Stack direction="row" spacing={1}>
          {['ALL', 'ADMIN', 'AGENT', 'CUSTOMER'].map((r) => (
            <Chip key={r} label={r === 'ALL' ? 'All Users' : r} clickable color={roleFilter === r ? 'primary' : 'default'} onClick={() => setRoleFilter(r)} />
          ))}
        </Stack>
        <Button variant="contained" color="warning" startIcon={<PersonAddAlt1Icon />} onClick={() => setOpenAdd(true)}>
          Create Agent Account
        </Button>
      </Stack>

      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Phone</strong></TableCell>
                <TableCell><strong>Role</strong></TableCell>
                <TableCell><strong>Orders</strong></TableCell>
                <TableCell><strong>Joined</strong></TableCell>
                <TableCell align="right"><strong>Active</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell><strong>{u.full_name}</strong></TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.phone}</TableCell>
                  <TableCell>
                    <Chip
                      label={u.role}
                      size="small"
                      color={u.role === 'ADMIN' ? 'primary' : u.role === 'AGENT' ? 'secondary' : 'default'}
                    />
                  </TableCell>
                  <TableCell>{u.role === 'AGENT' ? `${u.agent_orders} assigned` : `${u.customer_orders} placed`}</TableCell>
                  <TableCell>{formatDate(u.created_at)}</TableCell>
                  <TableCell align="right">
                    <FormControlLabel
                      label=""
                      control={
                        <Switch
                          checked={u.is_active}
                          disabled={u.role === 'ADMIN'}
                          onChange={() => handleToggleActive(u)}
                        />
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Agent Account</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField fullWidth required label="Full Name" value={newAgent.full_name} onChange={(e) => setNewAgent({ ...newAgent, full_name: e.target.value })} />
            <TextField fullWidth required type="email" label="Email" value={newAgent.email} onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })} />
            <TextField fullWidth required label="Phone Number" value={newAgent.phone} onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })} />
            <TextField fullWidth label="Market Hub / Address" value={newAgent.address} onChange={(e) => setNewAgent({ ...newAgent, address: e.target.value })} />
            <TextField fullWidth required type="password" label="Temporary Password" value={newAgent.password} onChange={(e) => setNewAgent({ ...newAgent, password: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleCreateAgent}>Create Agent</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
