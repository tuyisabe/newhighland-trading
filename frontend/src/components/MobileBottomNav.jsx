import React from 'react';
import { Paper, Box, Typography, ButtonBase } from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PhoneInTalkRoundedIcon from '@mui/icons-material/PhoneInTalkRounded';
import PhoneInTalkOutlinedIcon from '@mui/icons-material/PhoneInTalkOutlined';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getDashboardPath } from '../utils/constants';

export default function MobileBottomNav() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const ordersPath = user
    ? user.role === 'ADMIN'
      ? '/admin/orders'
      : user.role === 'AGENT'
      ? '/agent/orders'
      : '/customer/orders'
    : null;

  const accountPath = user ? getDashboardPath(user.role) : '/login';

  const items = [
    {
      key: 'home',
      label: t('nav_home'),
      to: '/',
      active: location.pathname === '/',
      icon: <HomeOutlinedIcon fontSize="small" />,
      activeIcon: <HomeRoundedIcon fontSize="small" />,
    },
    {
      key: 'shop',
      label: t('nav_shop'),
      to: '/shop',
      active: location.pathname.startsWith('/shop'),
      icon: <StorefrontOutlinedIcon fontSize="small" />,
      activeIcon: <StorefrontRoundedIcon fontSize="small" />,
    },
    ordersPath
      ? {
          key: 'orders',
          label: t('nav_orders'),
          to: ordersPath,
          active: location.pathname.includes('/orders'),
          icon: <ReceiptLongOutlinedIcon fontSize="small" />,
          activeIcon: <ReceiptLongRoundedIcon fontSize="small" />,
        }
      : {
          key: 'contact',
          label: t('nav_contact_short'),
          to: '/contact',
          active: location.pathname === '/contact',
          icon: <PhoneInTalkOutlinedIcon fontSize="small" />,
          activeIcon: <PhoneInTalkRoundedIcon fontSize="small" />,
        },
    {
      key: 'account',
      label: user ? t('nav_account') : t('nav_login'),
      to: accountPath,
      active: user
        ? location.pathname === accountPath
        : location.pathname === '/login' || location.pathname === '/register',
      icon: <PersonOutlineRoundedIcon fontSize="small" />,
      activeIcon: <PersonRoundedIcon fontSize="small" />,
    },
  ];

  return (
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
        bgcolor: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(16px)',
        borderTop: '1px solid rgba(27, 67, 50, 0.10)',
        boxShadow: '0 -8px 28px rgba(15, 42, 31, 0.10)',
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          alignItems: 'center',
          height: 64,
          px: 1,
        }}
      >
        {items.map((item) => {
          const iconEl = item.active ? item.activeIcon : item.icon;
          return (
            <ButtonBase
              key={item.key}
              onClick={() => navigate(item.to)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: 52,
                borderRadius: 3,
                color: item.active ? 'primary.main' : 'text.secondary',
                transition: 'all 0.2s ease',
              }}
            >
              <Box
                sx={{
                  px: 1.8,
                  py: 0.35,
                  borderRadius: 999,
                  bgcolor: item.active ? 'rgba(27, 67, 50, 0.12)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 0.2,
                  transition: 'background-color 0.2s ease',
                }}
              >
                {iconEl}
              </Box>
              <Typography
                variant="caption"
                sx={{
                  fontSize: '0.7rem',
                  fontWeight: item.active ? 800 : 600,
                  lineHeight: 1.1,
                  letterSpacing: '0.01em',
                }}
              >
                {item.label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Paper>
  );
}
