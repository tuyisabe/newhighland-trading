import React, { useState } from 'react';
import { Grid, Paper, Typography, TextField, Button, Stack, Divider, Chip } from '@mui/material';
import TranslateIcon from '@mui/icons-material/Translate';
import DashboardLayout from '../../components/DashboardLayout';
import { CUSTOMER_NAV } from './CustomerDashboard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGES } from '../../i18n/translations';
import api from '../../api/client';

export default function CustomerProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const { lang, setLang } = useLanguage();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUser(data.user);
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your contact & delivery details" roleLabel="CUSTOMER PORTAL" navItems={CUSTOMER_NAV}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper component="form" onSubmit={handleSaveProfile} elevation={0} sx={{ p: 3.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={2.5}>Personal Information</Typography>
            <Stack spacing={2}>
              <TextField label="Email" value={user?.email || ''} disabled fullWidth />
              <TextField label="Full Name" required fullWidth value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
              <TextField label="Phone Number" required fullWidth value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              <TextField label="Default Delivery Address" fullWidth value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
              <Button type="submit" variant="contained" color="primary">Save Changes</Button>
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper component="form" onSubmit={handleChangePassword} elevation={0} sx={{ p: 3.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Typography variant="h6" color="primary.main" mb={2.5}>Change Password</Typography>
            <Divider sx={{ mb: 2.5 }} />
            <Stack spacing={2}>
              <TextField type="password" label="Current Password" required fullWidth value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
              <TextField type="password" label="New Password (min 6 chars)" required fullWidth value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
              <Button type="submit" variant="contained" color="warning">Update Password</Button>
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ p: 3.5, mt: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={1}>
              <TranslateIcon color="primary" fontSize="small" />
              <Typography variant="h6" color="primary.main">Language Settings</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Choose your preferred language across the app.
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {LANGUAGES.map((l) => (
                <Chip
                  key={l.code}
                  label={l.name}
                  clickable
                  color={lang === l.code ? 'primary' : 'default'}
                  variant={lang === l.code ? 'filled' : 'outlined'}
                  onClick={() => {
                    setLang(l.code);
                    showToast(`Language changed to ${l.name}`);
                  }}
                />
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
