import React from 'react';
import { Box, Container, Grid, Typography, Link as MuiLink, Stack, IconButton, Divider } from '@mui/material';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();
  return (
    <Box component="footer" sx={{ bgcolor: '#0F2A1F', color: '#E8F2EC', pt: 7, pb: 4, mt: 'auto' }}>
      <Container maxWidth="xl">
        <Grid container spacing={5}>
          <Grid item xs={12} md={4}>
            <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
              <Box
                component="img"
                src="/images/logo.png"
                alt="New Highland Service and Trading Ltd"
                sx={{
                  height: 58,
                  width: 'auto',
                  objectFit: 'contain',
                  bgcolor: '#FFFFFF',
                  borderRadius: 1.5,
                  px: 1.25,
                  py: 0.6,
                  flexShrink: 0,
                }}
              />
              <Box>
                <Typography variant="subtitle1" fontWeight={800} color="#FFFFFF" lineHeight={1.2} sx={{ letterSpacing: '0.03em' }}>
                  NEW HIGHLAND SERVICE AND TRADING LTD
                </Typography>
                <Typography variant="caption" sx={{ color: '#95D5B2', fontWeight: 600 }}>
                  Fresh • Quality • Reliable Supply
                </Typography>
              </Box>
            </Stack>
            <Typography variant="body2" sx={{ color: '#C5DDD0', mb: 2.5, maxWidth: 360, lineHeight: 1.7 }}>
              Your trusted partner in fresh food and agricultural products in Kigali, Rwanda — serving hotels, restaurants, schools, businesses, and households.
            </Typography>
            <Stack direction="row" spacing={1}>
              {[
                { icon: <WhatsAppIcon fontSize="small" />, label: 'WhatsApp', href: 'https://wa.me/250788826615' },
                { icon: <InstagramIcon fontSize="small" />, label: 'Instagram (@newhighlandbusinessdelivery)', href: 'https://www.instagram.com/newhighlandbusinessdelivery/' },
                { icon: <FacebookIcon fontSize="small" />, label: 'Facebook (newhighlandbusinessdelivery)', href: 'https://www.facebook.com/106382691747574' },
              ].map((s) => (
                <IconButton
                  key={s.label}
                  component="a"
                  href={s.href}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label={s.label}
                  sx={{
                    color: '#FFFFFF',
                    bgcolor: 'rgba(255,255,255,0.1)',
                    '&:hover': { bgcolor: '#E76F51' },
                  }}
                >
                  {s.icon}
                </IconButton>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={6} sm={4} md={2}>
            <Typography variant="subtitle2" fontWeight={700} color="#FFFFFF" mb={2}>
              {t('quick_links')}
            </Typography>
            <Stack spacing={1.2}>
              {[
                { label: t('nav_home'), to: '/' },
                { label: t('shop_all'), to: '/shop' },
                { label: t('nav_about'), to: '/about' },
                { label: t('nav_contact'), to: '/contact' },
              ].map((item) => (
                <MuiLink
                  key={item.label}
                  component={Link}
                  to={item.to}
                  underline="hover"
                  sx={{ color: '#C5DDD0', fontSize: '0.9rem' }}
                >
                  {item.label}
                </MuiLink>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={6} sm={4} md={2}>
            <Typography variant="subtitle2" fontWeight={700} color="#FFFFFF" mb={2}>
              {t('categories_title')}
            </Typography>
            <Stack spacing={1.2}>
              {[
                { label: t('cat_fresh_fruits'), to: '/shop?category=fruits' },
                { label: t('cat_fresh_vegetables'), to: '/shop?category=vegetables' },
                { label: t('cat_quality_meat'), to: '/shop?category=meat' },
                { label: t('my_cart'), to: '/cart' },
              ].map((item) => (
                <MuiLink
                  key={item.label}
                  component={Link}
                  to={item.to}
                  underline="hover"
                  sx={{ color: '#C5DDD0', fontSize: '0.9rem' }}
                >
                  {item.label}
                </MuiLink>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={12} sm={4} md={4}>
            <Typography variant="subtitle2" fontWeight={700} color="#FFFFFF" mb={2}>
              {t('contact_details')}
            </Typography>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1.2} alignItems="center">
                <LocationOnOutlinedIcon sx={{ color: '#95D5B2', fontSize: 20 }} />
                <Typography variant="body2" color="#C5DDD0">
                  Nyabugogo, Kigali, Rwanda
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1.2} alignItems="center">
                <PhoneOutlinedIcon sx={{ color: '#95D5B2', fontSize: 20 }} />
                <Typography variant="body2" color="#C5DDD0">
                  +250 788 826 615 (WhatsApp &amp; Contact)
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1.2} alignItems="center">
                <EmailOutlinedIcon sx={{ color: '#95D5B2', fontSize: 20 }} />
                <Typography variant="body2" color="#C5DDD0">
                  orders@newhighland.rw
                </Typography>
              </Stack>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)', my: 4 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
          <Typography variant="caption" color="#9AB9A8">
            © {new Date().getFullYear()} New Highland Service and Trading Ltd · Kigali, Rwanda.
          </Typography>
          <Typography variant="caption" color="#9AB9A8">
            Mon – Sun: 7:00 AM – 8:00 PM · Same-day Kigali delivery
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
