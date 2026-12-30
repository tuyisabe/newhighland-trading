import React from 'react';
import { Chip } from '@mui/material';
import { ORDER_STATUS_META, REVIEW_STATUS_META } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';

export function OrderStatusChip({ status, size = 'small' }) {
  const { t } = useLanguage();
  const meta = ORDER_STATUS_META[status] || { label: status, bg: '#EEF2F0', text: '#334139' };
  return (
    <Chip
      label={t(`status_${status}`, meta.label)}
      size={size}
      sx={{
        bgcolor: meta.bg,
        color: meta.text,
        fontWeight: 700,
        fontSize: size === 'small' ? '0.73rem' : '0.82rem',
        border: `1px solid ${meta.text}22`,
      }}
    />
  );
}

export function ReviewStatusChip({ status, size = 'small' }) {
  const meta = REVIEW_STATUS_META[status] || { label: status, bg: '#EEF2F0', text: '#334139' };
  return (
    <Chip
      label={meta.label}
      size={size}
      sx={{
        bgcolor: meta.bg,
        color: meta.text,
        fontWeight: 700,
        fontSize: '0.73rem',
        border: `1px solid ${meta.text}22`,
      }}
    />
  );
}
