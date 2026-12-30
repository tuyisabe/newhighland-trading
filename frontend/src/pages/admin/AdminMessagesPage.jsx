import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Paper, Typography, Stack, Chip, Box, TextField, Button, Divider, Tabs, Tab,
} from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DashboardLayout from '../../components/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatDateTime } from '../../utils/constants';

export default function AdminMessagesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('whatsapp');
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({ delivery_fee: '2000', admin_whatsapp: '+250788826615' });

  const load = useCallback(() => {
    api.get('/admin/whatsapp-logs').then((r) => setLogs(r.data.logs || [])).catch(() => {});
    api.get('/admin/messages').then((r) => setMessages(r.data.messages || [])).catch(() => {});
    api.get('/admin/settings').then((r) => setSettings((prev) => ({ ...prev, ...(r.data.settings || {}) }))).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLiveUpdates(['orders', 'messages', 'settings'], load);

  const handleSaveSettings = async () => {
    try {
      await api.put('/admin/settings', settings);
      showToast('Platform settings saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResolveMessage = async (id, status) => {
    await api.put(`/admin/messages/${id}`, { status });
    showToast(`Message marked ${status}.`);
    load();
  };

  return (
    <DashboardLayout
      title="WhatsApp Logs, Inquiries & Settings"
      subtitle="Monitor automated order notifications, contact messages, and delivery settings"
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab value="whatsapp" label={`WhatsApp Notifications (${logs.length})`} />
        <Tab value="inquiries" label={`Contact Inquiries (${messages.length})`} />
        <Tab value="settings" label="Platform Settings" />
      </Tabs>

      {tab === 'whatsapp' && (
        <Stack spacing={2}>
          {logs.map((w) => (
            <Paper key={w.id} elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1} mb={1}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <WhatsAppIcon color="secondary" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                    {w.event_type} {w.order_ref ? `(${w.order_ref})` : ''} → {w.recipient_phone}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="caption" color="text.secondary">{formatDateTime(w.created_at)}</Typography>
                  <Chip label={w.delivery_status} size="small" color={w.delivery_status === 'SENT' ? 'success' : w.delivery_status === 'FAILED' ? 'error' : 'info'} />
                </Stack>
              </Stack>
              <Box sx={{ bgcolor: '#F4FAF6', p: 2, borderRadius: 2.5 }}>
                <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', m: 0 }}>
                  {w.message_body}
                </Typography>
              </Box>
            </Paper>
          ))}
        </Stack>
      )}

      {tab === 'inquiries' && (
        <Stack spacing={2}>
          {messages.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>No contact inquiries yet.</Paper>
          ) : (
            messages.map((m) => (
              <Paper key={m.id} elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main">{m.subject}</Typography>
                  <Chip label={m.status} size="small" color={m.status === 'RESOLVED' ? 'success' : 'warning'} />
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                  From: {m.name} ({m.email}{m.phone ? ` · ${m.phone}` : ''}) · {formatDateTime(m.created_at)}
                </Typography>
                <Typography variant="body2" mb={2}>{m.message}</Typography>
                {m.status !== 'RESOLVED' && (
                  <Button size="small" variant="outlined" onClick={() => handleResolveMessage(m.id, 'RESOLVED')}>
                    Mark Resolved
                  </Button>
                )}
              </Paper>
            ))
          )}
        </Stack>
      )}

      {tab === 'settings' && (
        <Grid container>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
              <Typography variant="h6" color="primary.main" mb={1}>Business Settings</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={2.5}>
                WhatsApp Cloud API credentials are securely stored in backend environment variables (<code>backend/.env</code>) and never exposed to the frontend.
              </Typography>
              <Divider sx={{ mb: 2.5 }} />
              <Stack spacing={2.5}>
                <TextField
                  fullWidth
                  type="number"
                  label="Default Delivery Fee (RWF)"
                  value={settings.delivery_fee}
                  onChange={(e) => setSettings({ ...settings, delivery_fee: e.target.value })}
                />
                <TextField
                  fullWidth
                  label="Admin WhatsApp Notification Number"
                  value={settings.admin_whatsapp}
                  onChange={(e) => setSettings({ ...settings, admin_whatsapp: e.target.value })}
                  helperText="Format: +250788XXXXXX"
                />
                <Button variant="contained" color="warning" onClick={handleSaveSettings}>
                  Save Settings
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}
    </DashboardLayout>
  );
}
