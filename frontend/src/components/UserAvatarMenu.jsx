import React, { useState, useRef } from 'react';
import {
  Avatar, Menu, MenuItem, Divider, Box, Typography, IconButton, CircularProgress, Stack, Chip,
} from '@mui/material';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import TranslateIcon from '@mui/icons-material/Translate';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';
import api from '../api/client';
import { getDashboardPath } from '../utils/constants';

export default function UserAvatarMenu({ showDashboardLink = true, showNameOnDesktop = false }) {
  const { user, logout, updateUser } = useAuth();
  const { showToast } = useToast();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  if (!user) return null;

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    navigate('/');
  };

  const handleUploadClick = () => {
    setAnchorEl(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await api.post('/auth/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      showToast('Profile picture updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleFileChange}
      />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="Account menu"
          sx={{ p: 0.35, border: '2px solid rgba(27,67,50,0.16)' }}
        >
          {uploading ? (
            <Box sx={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CircularProgress size={20} color="primary" />
            </Box>
          ) : (
            <Avatar
              src={user.avatar_url || undefined}
              alt={user.full_name}
              sx={{
                width: 34,
                height: 34,
                bgcolor: 'primary.main',
                fontWeight: 700,
                fontSize: '0.88rem',
              }}
            >
              {user.full_name?.charAt(0).toUpperCase()}
            </Avatar>
          )}
        </IconButton>

        {showNameOnDesktop && (
          <Box
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ display: { xs: 'none', sm: 'block' }, cursor: 'pointer', lineHeight: 1.15 }}
          >
            <Typography variant="subtitle2" fontWeight={700} color="primary.main">
              {user.full_name}
            </Typography>
            <Typography variant="caption" color="secondary.main" fontWeight={700} sx={{ fontSize: '0.65rem' }}>
              {user.role}
            </Typography>
          </Box>
        )}
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { mt: 1, borderRadius: 3, minWidth: 225, p: 0.5 } }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
            {user.full_name}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {user.email}
          </Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />

        {showDashboardLink && (
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              navigate(getDashboardPath(user.role));
            }}
            sx={{ borderRadius: 2 }}
          >
            <DashboardOutlinedIcon fontSize="small" sx={{ mr: 1.2, color: 'primary.main' }} />
            {user.role === 'ADMIN' ? t('nav_admin_dashboard') : user.role === 'AGENT' ? t('nav_agent_dashboard') : t('nav_dashboard')}
          </MenuItem>
        )}

        <MenuItem onClick={handleUploadClick} sx={{ borderRadius: 2 }}>
          <PhotoCameraOutlinedIcon fontSize="small" sx={{ mr: 1.2, color: 'secondary.main' }} />
          {user.avatar_url ? t('nav_change_photo') : t('nav_upload_photo')}
        </MenuItem>

        <Divider sx={{ my: 0.5 }} />
        <Box sx={{ px: 2, py: 1 }}>
          <Stack direction="row" alignItems="center" spacing={0.75} mb={0.75}>
            <TranslateIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              Language
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75}>
            {LANGUAGES.map((l) => (
              <Chip
                key={l.code}
                label={l.label}
                size="small"
                clickable
                color={lang === l.code ? 'primary' : 'default'}
                variant={lang === l.code ? 'filled' : 'outlined'}
                onClick={() => setLang(l.code)}
                sx={{ fontWeight: 700, fontSize: '0.72rem' }}
              />
            ))}
          </Stack>
        </Box>

        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={handleLogout} sx={{ color: 'error.main', borderRadius: 2 }}>
          <LogoutIcon fontSize="small" sx={{ mr: 1.2 }} />
          {t('nav_logout')}
        </MenuItem>
      </Menu>
    </>
  );
}
