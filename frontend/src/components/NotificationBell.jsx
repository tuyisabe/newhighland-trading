import React, { useState, useEffect, useCallback } from 'react';
import {
  IconButton, Badge, Popover, Box, Typography, Button, List, ListItemButton,
  ListItemText, Divider, Stack,
} from '@mui/material';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLiveUpdates } from '../hooks/useLiveUpdates';
import { formatDateTime } from '../utils/constants';

export default function NotificationBell({ light = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useLiveUpdates(['notifications', 'orders'], fetchNotifications);

  if (!user) return null;

  const open = Boolean(anchorEl);

  const handleOpen = (e) => {
    setAnchorEl(e.currentTarget);
    fetchNotifications();
  };

  const handleMarkAll = async () => {
    await api.put('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleClickItem = async (notif) => {
    if (!notif.is_read) {
      api.put(`/notifications/${notif.id}/read`).catch(() => {});
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setAnchorEl(null);
    if (notif.link) navigate(notif.link);
  };

  return (
    <>
      <IconButton
        onClick={handleOpen}
        aria-label="Notifications"
        sx={{ color: light ? '#FFFFFF' : 'primary.main' }}
      >
        <Badge badgeContent={unreadCount} color="warning">
          <NotificationsOutlinedIcon />
        </Badge>
      </IconButton>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { width: { xs: 310, sm: 370 }, maxHeight: 440, borderRadius: 3, mt: 1 } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" px={2} py={1.5}>
          <Typography variant="subtitle1" fontWeight={700} color="primary.main">
            Notifications ({unreadCount})
          </Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={handleMarkAll}>
              Mark all read
            </Button>
          )}
        </Stack>
        <Divider />
        {notifications.length === 0 ? (
          <Box p={3} textAlign="center">
            <Typography variant="body2" color="text.secondary">
              You are all caught up!
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {notifications.map((n) => (
              <React.Fragment key={n.id}>
                <ListItemButton
                  onClick={() => handleClickItem(n)}
                  sx={{
                    bgcolor: n.is_read ? 'transparent' : 'rgba(64, 145, 108, 0.08)',
                    alignItems: 'flex-start',
                    py: 1.5,
                  }}
                >
                  <ListItemText
                    primary={
                      <Typography variant="subtitle2" fontWeight={n.is_read ? 600 : 700} color="primary.main">
                        {n.title}
                      </Typography>
                    }
                    secondary={
                      <>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                          {n.message}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.7rem' }}>
                          {formatDateTime(n.created_at)}
                        </Typography>
                      </>
                    }
                  />
                </ListItemButton>
                <Divider />
              </React.Fragment>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
}
