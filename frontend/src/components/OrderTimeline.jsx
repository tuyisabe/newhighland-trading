import React from 'react';
import { Box, Typography, Paper, Stack, Chip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import CancelIcon from '@mui/icons-material/Cancel';
import AdjustIcon from '@mui/icons-material/Adjust';
import { ORDER_STEPS, formatDateTime } from '../utils/constants';

export default function OrderTimeline({ currentStatus, history = [] }) {
  const isCancelled = currentStatus === 'CANCELLED';
  const currentIdx = ORDER_STEPS.findIndex((s) => s.key === currentStatus);

  const historyByStatus = {};
  for (const h of history) {
    historyByStatus[h.status] = h;
  }

  return (
    <Paper sx={{ p: { xs: 2.5, md: 3 }, border: '1px solid rgba(27,67,50,0.08)' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
        <Typography variant="h6" color="primary.main">
          Live Order Tracking
        </Typography>
        {isCancelled && (
          <Chip
            icon={<CancelIcon />}
            label="Order Cancelled"
            color="error"
            size="small"
            sx={{ fontWeight: 700 }}
          />
        )}
      </Stack>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {ORDER_STEPS.map((step, index) => {
          const histEntry = historyByStatus[step.key];
          const isCompleted = !isCancelled && (index < currentIdx || step.key === 'DELIVERED' && currentStatus === 'DELIVERED');
          const isCurrent = !isCancelled && index === currentIdx && step.key !== 'DELIVERED';
          const isLast = index === ORDER_STEPS.length - 1;

          return (
            <Box key={step.key} sx={{ display: 'flex', gap: 2 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 28 }}>
                {isCompleted ? (
                  <CheckCircleIcon sx={{ color: 'secondary.main', fontSize: 24, zIndex: 1 }} />
                ) : isCurrent ? (
                  <AdjustIcon sx={{ color: '#E76F51', fontSize: 26, zIndex: 1 }} />
                ) : (
                  <RadioButtonUncheckedIcon sx={{ color: '#CBD5D0', fontSize: 22, zIndex: 1 }} />
                )}
                {!isLast && (
                  <Box
                    sx={{
                      width: 2,
                      flex: 1,
                      minHeight: 24,
                      my: 0.25,
                      bgcolor: isCompleted ? 'secondary.light' : '#E2E8E5',
                    }}
                  />
                )}
              </Box>

              <Box sx={{ pb: isLast ? 0 : 2, flex: 1 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={0.5}>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: isCurrent || isCompleted ? 700 : 500,
                      color: isCurrent ? '#E76F51' : isCompleted ? 'primary.main' : 'text.secondary',
                    }}
                  >
                    {index + 1}. {step.label}
                  </Typography>
                  {histEntry && (
                    <Typography variant="caption" color="text.secondary">
                      {formatDateTime(histEntry.created_at)}
                    </Typography>
                  )}
                </Stack>
                {histEntry?.note && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                    {histEntry.note}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}
