import React, { useState } from 'react';
import { Button, Menu, MenuItem, ListItemText, Typography } from '@mui/material';
import TranslateIcon from '@mui/icons-material/Translate';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CheckIcon from '@mui/icons-material/Check';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  const [anchorEl, setAnchorEl] = useState(null);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <>
      <Button
        onClick={(e) => setAnchorEl(e.currentTarget)}
        size="small"
        startIcon={<TranslateIcon sx={{ fontSize: 17 }} />}
        endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
        aria-label="Change language"
        sx={{
          minWidth: 'auto',
          px: { xs: 1, sm: 1.4 },
          py: 0.55,
          borderRadius: 999,
          color: 'primary.main',
          bgcolor: '#FAF7F2',
          border: '1px solid rgba(27,67,50,0.14)',
          fontWeight: 700,
          fontSize: '0.78rem',
        }}
      >
        {current.label}
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { mt: 1, borderRadius: 3, minWidth: 165, p: 0.5 } }}
      >
        {LANGUAGES.map((l) => (
          <MenuItem
            key={l.code}
            selected={l.code === lang}
            onClick={() => {
              setLang(l.code);
              setAnchorEl(null);
            }}
            sx={{ borderRadius: 2 }}
          >
            <ListItemText>
              <Typography variant="body2" fontWeight={l.code === lang ? 700 : 500}>
                {l.name}
              </Typography>
            </ListItemText>
            {l.code === lang && <CheckIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
