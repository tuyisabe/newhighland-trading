import React from 'react';
import {
  Box, Drawer, AppBar, Toolbar, Typography, List, ListItemButton,
  ListItemIcon, ListItemText, Stack, Divider, Button, Chip, Paper, ButtonBase,
} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from './NotificationBell';
import UserAvatarMenu from './UserAvatarMenu';
import LanguageSwitcher from './LanguageSwitcher';

const DRAWER_WIDTH = 264;

export default function DashboardLayout({ title, subtitle, roleLabel, navItems = [], children }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#0F2A1F', color: '#FFFFFF' }}>
      <Box component={Link} to="/" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.25, textDecoration: 'none' }}>
        <Box
          component="img"
          src="/images/logo.png"
          alt="New Highland Service and Trading Ltd"
          sx={{
            height: 44,
            width: 'auto',
            objectFit: 'contain',
            bgcolor: '#FFFFFF',
            borderRadius: 1.5,
            px: 1,
            py: 0.4,
            flexShrink: 0,
          }}
        />
        <Box>
          <Typography variant="caption" fontWeight={800} color="#FFFFFF" lineHeight={1.15} display="block">
            NEW HIGHLAND
          </Typography>
          <Typography variant="caption" sx={{ color: '#95D5B2', fontWeight: 700, fontSize: '0.62rem', letterSpacing: '0.08em' }}>
            {roleLabel}
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', mx: 2 }} />

      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {navItems.map((item) => {
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
          return (
            <ListItemButton
              key={item.to}
              component={Link}
              to={item.to}
              sx={{
                borderRadius: 2.5,
                mb: 0.6,
                color: active ? '#FFFFFF' : '#C5DDD0',
                bgcolor: active ? 'rgba(64,145,108,0.35)' : 'transparent',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              <ListItemIcon sx={{ color: active ? '#95D5B2' : '#8FB5A0', minWidth: 38 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: active ? 700 : 500, fontSize: '0.92rem' }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', mx: 2 }} />
      <Box sx={{ p: 2 }}>
        <Button
          fullWidth
          component={Link}
          to="/shop"
          startIcon={<StorefrontIcon />}
          sx={{
            justifyContent: 'flex-start',
            color: '#C5DDD0',
            mb: 1,
            '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#FFFFFF' },
          }}
        >
          Back to Storefront
        </Button>
        <Button
          fullWidth
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          sx={{
            justifyContent: 'flex-start',
            color: '#F4A28C',
            '&:hover': { bgcolor: 'rgba(231,111,81,0.15)' },
          }}
        >
          Sign Out
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#FAF7F2' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: '#FFFFFF',
          color: 'text.primary',
          borderBottom: '1px solid rgba(27,67,50,0.08)',
        }}
      >
        <Toolbar sx={{ minHeight: 68, justifyContent: 'space-between', px: { xs: 2, md: 3 } }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box>
              <Typography variant="h6" color="primary.main" lineHeight={1.15} sx={{ fontSize: { xs: '1.05rem', sm: '1.2rem' } }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
              <LanguageSwitcher />
            </Box>
            <NotificationBell />
            <Chip
              label={user?.role}
              size="small"
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                bgcolor: 'rgba(64,145,108,0.12)',
                color: 'primary.main',
                fontWeight: 700,
              }}
            />
            <UserAvatarMenu showDashboardLink={false} showNameOnDesktop />
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Sidebar (desktop only; mobile uses bottom navigation bar) */}
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 }, display: { xs: 'none', md: 'block' } }}>
        <Drawer
          variant="permanent"
          open
          sx={{
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 'none' },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3, md: 3.5 },
          pb: { xs: 11, md: 3.5 },
          mt: '68px',
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          maxWidth: '100%',
        }}
      >
        {children}
      </Box>

      {/* Mobile App-Style Bottom Navigation for Dashboards */}
      <Paper
        elevation={8}
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1250,
          borderRadius: '20px 20px 0 0',
          bgcolor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(27, 67, 50, 0.10)',
          boxShadow: '0 -8px 28px rgba(15, 42, 31, 0.10)',
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        {(() => {
          const shopItem = { label: t('nav_shop'), to: '/shop', icon: <StorefrontIcon />, exact: false };
          const bottomItems = navItems.length > 0
            ? [navItems[0], shopItem, ...navItems.slice(1, 4)]
            : [shopItem];
          const formatBottomLabel = (lbl, to) => {
            if (to === '/shop') return t('nav_shop');
            const lower = lbl.toLowerCase();
            if (lower.includes('overview') || lower.includes('dashboard')) return t('nav_overview');
            if (lower.includes('order')) return t('nav_orders');
            if (lower.includes('list')) return t('nav_lists');
            if (lower.includes('profile')) return t('nav_profile');
            if (lower.includes('product')) return 'Products';
            if (lower.includes('user')) return 'Users';
            return lbl.split(' ')[0];
          };
          return (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${bottomItems.length}, 1fr)`,
                alignItems: 'center',
                height: 66,
                px: 0.5,
              }}
            >
              {bottomItems.map((item) => {
                const active = item.exact
                  ? location.pathname === item.to
                  : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                return (
                  <ButtonBase
                    key={item.to}
                    component={Link}
                    to={item.to}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 54,
                      borderRadius: 3,
                      color: active ? 'primary.main' : 'text.secondary',
                    }}
                  >
                    <Box
                      sx={{
                        px: 1.4,
                        py: 0.3,
                        borderRadius: 999,
                        bgcolor: active ? 'rgba(27, 67, 50, 0.12)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        mb: 0.2,
                      }}
                    >
                      {item.icon}
                    </Box>
                    <Typography variant="caption" sx={{ fontSize: '0.67rem', fontWeight: active ? 800 : 600, lineHeight: 1.1 }}>
                      {formatBottomLabel(item.label, item.to)}
                    </Typography>
                  </ButtonBase>
                );
              })}
            </Box>
          );
        })()}
      </Paper>
    </Box>
  );
}
