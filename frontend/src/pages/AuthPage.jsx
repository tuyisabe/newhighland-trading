import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Container, Paper, Typography, TextField, Button, Stack, Alert,
  Tabs, Tab, Divider,
} from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/client';
import { getDashboardPath } from '../utils/constants';

export default function AuthPage({ defaultMode = 'login' }) {
  const [mode, setMode] = useState(defaultMode);
  const { login, register, loginWithGoogle } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const googleBtnRef = useRef(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');

  useEffect(() => {
    api.get('/auth/google/config')
      .then((res) => {
        if (res.data?.clientId) setGoogleClientId(res.data.clientId);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let cancelled = false;

    const renderBtn = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      const parentW = googleBtnRef.current.parentElement?.clientWidth || 300;
      const btnWidth = Math.min(380, Math.max(220, parentW - 4));
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: btnWidth,
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'center',
      });
    };

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setError('');
          setLoading(true);
          try {
            const loggedUser = await loginWithGoogle(response.credential);
            navigate(from || getDashboardPath(loggedUser.role), { replace: true });
          } catch (err) {
            setError(err.message);
          } finally {
            setLoading(false);
          }
        },
      });
      renderBtn();
      return true;
    };

    let timer = null;
    if (!initGoogle()) {
      timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 250);
    }
    window.addEventListener('resize', renderBtn);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      window.removeEventListener('resize', renderBtn);
    };
  }, [googleClientId, loginWithGoogle, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(form.email, form.password);
      } else {
        loggedUser = await register(form);
      }
      navigate(from || getDashboardPath(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: '#FAF7F2', py: { xs: 5, md: 8 }, minHeight: '80vh', display: 'flex', alignItems: 'center' }}>
      <Container maxWidth="sm">
        <Paper elevation={0} sx={{ p: { xs: 3, sm: 5 }, borderRadius: 5, border: '1px solid rgba(27,67,50,0.09)' }}>
          <Stack alignItems="center" mb={3}>
            <Box component={Link} to="/" sx={{ display: 'inline-block', mb: 1.5 }}>
              <Box
                component="img"
                src="/images/logo.png"
                alt="New Highland Service and Trading Ltd"
                sx={{
                  height: 76,
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </Box>
            <Typography variant="h4" color="primary.main" fontWeight={800}>
              {mode === 'login' ? t('welcome_back') : t('create_account')}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Newhighland Service &amp; Trading
            </Typography>
          </Stack>

          <Tabs
            value={mode}
            onChange={(_, val) => { setMode(val); setError(''); }}
            variant="fullWidth"
            sx={{ mb: 3, bgcolor: '#FAF7F2', borderRadius: 3, p: 0.5 }}
          >
            <Tab value="login" label={t('sign_in')} sx={{ borderRadius: 2.5, fontWeight: 700 }} />
            <Tab value="register" label={t('register_customer')} sx={{ borderRadius: 2.5, fontWeight: 700 }} />
          </Tabs>

          {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>{error}</Alert>}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {mode === 'register' && (
                <TextField
                  fullWidth
                  required
                  label="Full Name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              )}
              <TextField
                fullWidth
                required
                type="email"
                label="Email Address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {mode === 'register' && (
                <>
                  <TextField
                    fullWidth
                    required
                    label="Phone Number (WhatsApp preferred)"
                    placeholder="+250788..."
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  <TextField
                    fullWidth
                    label="Default Delivery Address"
                    placeholder="e.g., KG 15 Ave, Kacyiru, Kigali"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </>
              )}
              <TextField
                fullWidth
                required
                type="password"
                label="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                helperText={mode === 'register' ? 'Minimum 6 characters' : ''}
              />
              <Button
                fullWidth
                type="submit"
                variant="contained"
                color="warning"
                size="large"
                disabled={loading}
                sx={{ py: 1.4, mt: 1 }}
              >
                {loading ? '...' : mode === 'login' ? t('sign_in') : t('create_account')}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my: 3 }}>
            <Typography variant="caption" color="text.secondary">
              {t('or_divider')}
            </Typography>
          </Divider>

          {googleClientId ? (
            <Box
              ref={googleBtnRef}
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                width: '100%',
                maxWidth: '100%',
                overflow: 'hidden',
                minHeight: 46,
              }}
            />
          ) : (
            <Stack spacing={1} alignItems="center">
              <Button
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={() =>
                  setError('Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to backend/.env and restart the server.')
                }
                sx={{
                  py: 1.2,
                  borderColor: 'rgba(27,67,50,0.22)',
                  color: 'text.primary',
                  fontWeight: 600,
                }}
              >
                Continue with Google
              </Button>
              <Typography variant="caption" color="text.secondary" textAlign="center">
                Requires <code>GOOGLE_CLIENT_ID</code> in <code>backend/.env</code>
              </Typography>
            </Stack>
          )}
        </Paper>
      </Container>
    </Box>
  );
}
