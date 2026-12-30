import React from 'react';
import {
  AppBar, Toolbar, Container, Box, Typography, Button, IconButton, Badge, Stack,
} from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import NotificationBell from './NotificationBell';
import UserAvatarMenu from './UserAvatarMenu';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';

const NAV_LINKS = [
  { key: 'nav_home', to: '/' },
  { key: 'nav_shop', to: '/shop' },
  { key: 'nav_fruits', to: '/shop?category=fruits' },
  { key: 'nav_vegetables', to: '/shop?category=vegetables' },
  { key: 'nav_meat', to: '/shop?category=meat' },
  { key: 'nav_about', to: '/about' },
  { key: 'nav_contact', to: '/contact' },
];

export default function Navbar() {
  const { user } = useAuth();
  const { totalCount } = useCart();
  const { t } = useLanguage();
  const location = useLocation();

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/';
    if (to.includes('?')) {
      return `${location.pathname}${location.search}` === to;
    }
    return location.pathname === to && !location.search;
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(255,255,255,0.94)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(27,67,50,0.09)',
        color: 'text.primary',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 74 }, gap: 1 }}>
          {/* Brand Logo */}
          <Box
            component={Link}
            to="/"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              textDecoration: 'none',
              mr: { lg: 4 },
            }}
          >
            <Box
              component="img"
              src="/images/logo.png"
              alt="New Highland Service and Trading Ltd"
              sx={{
                height: { xs: 44, sm: 54 },
                width: 'auto',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
          </Box>

          {/* Desktop Navigation */}
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: 'none', lg: 'flex' }, flexGrow: 1, alignItems: 'center' }}
          >
            {NAV_LINKS.map((link) => (
              <Button
                key={link.key}
                component={Link}
                to={link.to}
                sx={{
                  color: isActive(link.to) ? 'primary.main' : 'text.secondary',
                  fontWeight: isActive(link.to) ? 700 : 500,
                  bgcolor: isActive(link.to) ? 'rgba(64,145,108,0.10)' : 'transparent',
                  px: 1.6,
                  py: 0.9,
                  fontSize: '0.9rem',
                  '&:hover': { bgcolor: 'rgba(27,67,50,0.06)', color: 'primary.main' },
                }}
              >
                {t(link.key)}
              </Button>
            ))}
          </Stack>

          <Box sx={{ flexGrow: { xs: 1, lg: 0 } }} />

          {/* Right Actions */}
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ display: user ? { xs: 'none', md: 'inline-flex' } : 'inline-flex' }}>
              <LanguageSwitcher />
            </Box>
            {user && <NotificationBell />}

            <IconButton
              component={Link}
              to="/cart"
              aria-label="Shopping cart"
              sx={{ color: 'primary.main' }}
            >
              <Badge badgeContent={totalCount} color="warning">
                <ShoppingCartOutlinedIcon />
              </Badge>
            </IconButton>

            {user ? (
              <UserAvatarMenu showDashboardLink showNameOnDesktop={false} />
            ) : (
              <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
                <Button component={Link} to="/login" variant="outlined" color="primary" sx={{ py: 0.75 }}>
                  {t('nav_login')}
                </Button>
                <Button component={Link} to="/register" variant="contained" color="warning" sx={{ py: 0.75 }}>
                  {t('nav_register')}
                </Button>
              </Stack>
            )}
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
