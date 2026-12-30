import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Container, Typography, Button, Grid, Stack, Card, CardContent,
  Avatar, Paper, Chip, Skeleton,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import TouchAppOutlinedIcon from '@mui/icons-material/TouchAppOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import StarIcon from '@mui/icons-material/Star';
import { Link } from 'react-router-dom';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { useLiveUpdates } from '../hooks/useLiveUpdates';

const WHY_ITEMS = [
  { icon: <VerifiedOutlinedIcon />, titleKey: 'why_1_t', descKey: 'why_1_d' },
  { icon: <SpaOutlinedIcon />, titleKey: 'why_2_t', descKey: 'why_2_d' },
  { icon: <LocalShippingOutlinedIcon />, titleKey: 'why_3_t', descKey: 'why_3_d' },
  { icon: <TouchAppOutlinedIcon />, titleKey: 'why_4_t', descKey: 'why_4_d' },
  { icon: <SupportAgentOutlinedIcon />, titleKey: 'why_5_t', descKey: 'why_5_d' },
];

const HOW_STEPS = [
  { icon: <ShoppingBagOutlinedIcon />, step: '01', titleKey: 'how_1_t', descKey: 'how_1_d' },
  { icon: <PlaylistAddCheckOutlinedIcon />, step: '02', titleKey: 'how_2_t', descKey: 'how_2_d' },
  { icon: <SendOutlinedIcon />, step: '03', titleKey: 'how_3_t', descKey: 'how_3_d' },
  { icon: <Inventory2OutlinedIcon />, step: '04', titleKey: 'how_4_t', descKey: 'how_4_d' },
  { icon: <HomeOutlinedIcon />, step: '05', titleKey: 'how_5_t', descKey: 'how_5_d' },
];

const TESTIMONIALS = [
  { name: 'Claudine Mukeshimana', role: 'Home Chef, Kacyiru', text: 'The mangoes and baby spinach arrived crisp and fresh! Knowing the exact final price before delivery makes shopping with Newhighland effortless.' },
  { name: 'Patrick Mugisha', role: 'Restaurant Manager, Kimihurura', text: 'Reliable morning deliveries and consistently clean beef cuts. Their agents even suggested a great alternative when bell peppers ran low.' },
  { name: 'Aline Uwase', role: 'Busy Parent, Kicukiro', text: 'I save my weekly family shopping list and reorder in two clicks. The live order tracker and WhatsApp updates give total peace of mind.' },
];

export default function HomePage() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHome = useCallback(() => {
    Promise.all([api.get('/products/categories'), api.get('/products/featured')])
      .then(([catRes, featRes]) => {
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useLiveUpdates(['products'], loadHome);

  return (
    <Box>
      {/* 1. HERO SECTION */}
      <Box
        sx={{
          position: 'relative',
          minHeight: { xs: 520, md: 600 },
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          bgcolor: '#0F2A1F',
        }}
      >
        <Box
          component="img"
          src="/images/hero-fresh.jpg"
          alt="Fresh fruits, vegetables, and herbs from Newhighland Service & Trading"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(95deg, rgba(15,42,31,0.92) 0%, rgba(15,42,31,0.78) 48%, rgba(15,42,31,0.28) 100%)',
          }}
        />
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2, py: { xs: 8, md: 10 } }}>
          <Box maxWidth={650}>
            <Chip
              label={t('hero_badge')}
              sx={{
                bgcolor: 'rgba(255,255,255,0.14)',
                color: '#FDE8D7',
                border: '1px solid rgba(255,255,255,0.24)',
                backdropFilter: 'blur(6px)',
                mb: 3,
                fontWeight: 700,
              }}
            />
            <Typography
              variant="h1"
              sx={{
                color: '#FFFFFF',
                fontSize: { xs: '2.4rem', sm: '3.2rem', md: '3.9rem' },
                mb: 2.5,
              }}
            >
              {t('hero_title')}
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: '#DFECE5',
                fontWeight: 400,
                lineHeight: 1.65,
                mb: 4,
                fontSize: { xs: '1.02rem', md: '1.2rem' },
              }}
            >
              {t('hero_subtitle')}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button
                component={Link}
                to="/shop"
                variant="contained"
                color="warning"
                size="large"
                endIcon={<ArrowForwardIcon />}
                sx={{ px: 4, py: 1.5, fontSize: '1rem', fontWeight: 700 }}
              >
                {t('hero_shop_now')}
              </Button>
              <Button
                component={Link}
                to="/register"
                variant="outlined"
                size="large"
                sx={{
                  px: 3.5,
                  py: 1.5,
                  color: '#FFFFFF',
                  borderColor: 'rgba(255,255,255,0.55)',
                  '&:hover': { borderColor: '#FFFFFF', bgcolor: 'rgba(255,255,255,0.1)' },
                }}
              >
                {t('hero_create_account')}
              </Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* 2. PRODUCT CATEGORIES */}
      <Box sx={{ py: { xs: 7, md: 9 }, bgcolor: '#FAF7F2' }}>
        <Container maxWidth="xl">
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} mb={5} spacing={2}>
            <Box>
              <Typography variant="overline" color="secondary.main" fontWeight={800} letterSpacing="0.12em">
                {t('explore_freshness')}
              </Typography>
              <Typography variant="h2" color="primary.main" sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
                {t('shop_by_category')}
              </Typography>
            </Box>
            <Button component={Link} to="/shop" endIcon={<ArrowForwardIcon />} color="primary" sx={{ fontWeight: 700 }}>
              {t('view_all_products')}
            </Button>
          </Stack>

          <Grid container spacing={3}>
            {(loading ? [{ id: 1 }, { id: 2 }, { id: 3 }] : categories).map((cat) => (
              <Grid item xs={12} md={4} key={cat.id}>
                {loading ? (
                  <Skeleton variant="rounded" height={280} sx={{ borderRadius: 4 }} />
                ) : (
                  <Card
                    component={Link}
                    to={`/shop?category=${cat.slug}`}
                    sx={{
                      display: 'block',
                      textDecoration: 'none',
                      position: 'relative',
                      height: 290,
                      overflow: 'hidden',
                      borderRadius: 4,
                      '&:hover img': { transform: 'scale(1.06)' },
                    }}
                  >
                    <Box
                      component="img"
                      src={cat.image_url || '/images/cat-vegetables.jpg'}
                      alt={cat.name}
                      sx={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.45s ease',
                      }}
                      onError={(e) => { e.currentTarget.src = '/images/hero-fresh.jpg'; }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(15,42,31,0.05) 35%, rgba(15,42,31,0.88) 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        p: 3,
                      }}
                    >
                      <Chip
                        label={`${cat.product_count || 0} ${t('products_count')}`}
                        size="small"
                        sx={{
                          alignSelf: 'flex-start',
                          bgcolor: '#E76F51',
                          color: '#FFFFFF',
                          mb: 1,
                          fontSize: '0.72rem',
                        }}
                      />
                      <Typography variant="h4" color="#FFFFFF" mb={0.5}>
                        {cat.slug === 'meat' ? t('cat_quality_meat') : cat.slug === 'fruits' ? t('cat_fresh_fruits') : t('cat_fresh_vegetables')}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#DCE9E2' }}>
                        {cat.description}
                      </Typography>
                    </Box>
                  </Card>
                )}
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* 3. FEATURED PRODUCTS */}
      <Box sx={{ py: { xs: 7, md: 9 }, bgcolor: '#FFFFFF' }}>
        <Container maxWidth="xl">
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} mb={5} spacing={2}>
            <Box>
              <Typography variant="overline" color="warning.main" fontWeight={800} letterSpacing="0.12em">
                {t('hand_picked_daily')}
              </Typography>
              <Typography variant="h2" color="primary.main" sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
                {t('featured_products')}
              </Typography>
            </Box>
            <Button component={Link} to="/shop" variant="outlined" color="primary" endIcon={<ArrowForwardIcon />}>
              {t('browse_full_catalog')}
            </Button>
          </Stack>

          <Grid container spacing={{ xs: 1.5, sm: 2 }}>
            {(loading ? Array.from({ length: 6 }).map((_, i) => ({ id: i })) : featured).map((prod) => (
              <Grid item xs={6} sm={4} md={3} lg={2} key={prod.id}>
                {loading ? (
                  <Skeleton variant="rounded" height={220} sx={{ borderRadius: 3 }} />
                ) : (
                  <ProductCard product={prod} />
                )}
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* 4. WHY CHOOSE US */}
      <Box sx={{ py: { xs: 7, md: 9 }, bgcolor: '#FAF7F2' }}>
        <Container maxWidth="xl">
          <Box textAlign="center" maxWidth={640} mx="auto" mb={6}>
            <Typography variant="overline" color="secondary.main" fontWeight={800} letterSpacing="0.12em">
              {t('our_promise')}
            </Typography>
            <Typography variant="h2" color="primary.main" mb={1.5} sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
              {t('why_choose_title')}
            </Typography>
            <Typography color="text.secondary">
              {t('why_choose_sub')}
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {WHY_ITEMS.map((item) => (
              <Grid item xs={12} sm={6} md={4} lg={2.4} key={item.titleKey}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    height: '100%',
                    border: '1px solid rgba(27,67,50,0.08)',
                    borderRadius: 4,
                    textAlign: 'center',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'translateY(-3px)', borderColor: 'secondary.light' },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 54,
                      height: 54,
                      mx: 'auto',
                      mb: 2,
                      bgcolor: 'rgba(64,145,108,0.12)',
                      color: 'primary.main',
                    }}
                  >
                    {item.icon}
                  </Avatar>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main" mb={1}>
                    {t(item.titleKey)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" lineHeight={1.6}>
                    {t(item.descKey)}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Vision, Mission & Slogan */}
          <Grid container spacing={3} mt={3}>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
                <Typography variant="overline" color="secondary.main" fontWeight={800}>Our Vision</Typography>
                <Typography variant="body2" color="text.secondary" mt={1} lineHeight={1.7}>
                  To become one of Rwanda&apos;s most trusted and recognized suppliers of fresh food and agricultural products, known for quality, reliability and excellent customer service.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
                <Typography variant="overline" color="warning.main" fontWeight={800}>Our Mission</Typography>
                <Typography variant="body2" color="text.secondary" mt={1} lineHeight={1.7}>
                  To provide customers with fresh, quality and affordable food products through reliable sourcing, efficient distribution and professional customer service.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: 4, bgcolor: '#1B4332', color: '#FFFFFF' }}>
                <Typography variant="overline" sx={{ color: '#F4A28C' }} fontWeight={800}>Our Slogan</Typography>
                <Typography variant="h6" fontWeight={800} mt={0.5} mb={1}>
                  Fresh • Quality • Reliable Supply
                </Typography>
                <Typography variant="body2" sx={{ color: '#C5DDD0', lineHeight: 1.65 }}>
                  At New Highland Service and Trading Ltd, we believe that good food begins with quality and trust.
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 5. HOW IT WORKS */}
      <Box sx={{ py: { xs: 7, md: 9 }, bgcolor: '#1B4332', color: '#FFFFFF' }}>
        <Container maxWidth="xl">
          <Box textAlign="center" maxWidth={640} mx="auto" mb={6}>
            <Typography variant="overline" sx={{ color: '#F4A28C' }} fontWeight={800} letterSpacing="0.12em">
              {t('simple_transparent')}
            </Typography>
            <Typography variant="h2" sx={{ color: '#FFFFFF', fontSize: { xs: '1.9rem', md: '2.4rem' } }} mb={1.5}>
              {t('how_title')}
            </Typography>
            <Typography sx={{ color: '#C5DDD0' }}>
              {t('how_sub')}
            </Typography>
          </Box>

          <Grid container spacing={2.5}>
            {HOW_STEPS.map((s) => (
              <Grid item xs={12} sm={6} md={4} lg={2.4} key={s.step}>
                <Box
                  sx={{
                    p: 3,
                    height: '100%',
                    borderRadius: 4,
                    bgcolor: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                    <Avatar sx={{ bgcolor: '#E76F51', width: 44, height: 44 }}>
                      {s.icon}
                    </Avatar>
                    <Typography variant="h5" sx={{ color: 'rgba(149,213,178,0.6)', fontWeight: 800 }}>
                      {s.step}
                    </Typography>
                  </Stack>
                  <Typography variant="subtitle1" fontWeight={700} color="#FFFFFF" mb={0.75}>
                    {t(s.titleKey)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#C5DDD0', lineHeight: 1.6 }}>
                    {t(s.descKey)}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* 6. CUSTOMER TESTIMONIALS */}
      <Box sx={{ py: { xs: 7, md: 9 }, bgcolor: '#FFFFFF' }}>
        <Container maxWidth="xl">
          <Box textAlign="center" maxWidth={600} mx="auto" mb={6}>
            <Typography variant="overline" color="secondary.main" fontWeight={800} letterSpacing="0.12em">
              {t('trusted_kigali')}
            </Typography>
            <Typography variant="h2" color="primary.main" sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
              {t('testimonials_title')}
            </Typography>
          </Box>
          <Grid container spacing={3}>
            {TESTIMONIALS.map((t) => (
              <Grid item xs={12} md={4} key={t.name}>
                <Card sx={{ height: '100%', bgcolor: '#FAF7F2', border: '1px solid rgba(27,67,50,0.08)' }}>
                  <CardContent sx={{ p: 3.5 }}>
                    <Stack direction="row" spacing={0.25} mb={2}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <StarIcon key={i} sx={{ color: '#F48C06', fontSize: 19 }} />
                      ))}
                    </Stack>
                    <Typography variant="body1" color="text.primary" sx={{ mb: 3, lineHeight: 1.7, fontStyle: 'italic' }}>
                      “{t.text}”
                    </Typography>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar sx={{ bgcolor: 'primary.main', fontWeight: 700 }}>{t.name.charAt(0)}</Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700} color="primary.main">{t.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{t.role}</Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* 7. CONTACT CTA BANNER */}
      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#FAF7F2' }}>
        <Container maxWidth="xl">
          <Paper
            elevation={0}
            sx={{
              p: { xs: 4, md: 6 },
              borderRadius: 5,
              background: 'linear-gradient(135deg, #1B4332 0%, #2D6A4F 100%)',
              color: '#FFFFFF',
            }}
          >
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={7}>
                <Typography variant="h3" mb={1.5} sx={{ fontSize: { xs: '1.7rem', md: '2.2rem' } }}>
                  {t('cta_title')}
                </Typography>
                <Typography sx={{ color: '#D3E6DC', mb: 3, maxWidth: 560 }}>
                  {t('cta_sub')}
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button component={Link} to="/shop" variant="contained" color="warning" size="large">
                    {t('start_shopping')}
                  </Button>
                  <Button
                    component={Link}
                    to="/contact"
                    variant="outlined"
                    size="large"
                    sx={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.5)' }}
                  >
                    {t('nav_contact')}
                  </Button>
                </Stack>
              </Grid>
              <Grid item xs={12} md={5}>
                <Stack spacing={2} sx={{ bgcolor: 'rgba(255,255,255,0.08)', p: 3, borderRadius: 3 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <PhoneOutlinedIcon sx={{ color: '#F4A28C' }} />
                    <Typography variant="body2">+250 788 826 615 (WhatsApp &amp; Call)</Typography>
                  </Stack>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <EmailOutlinedIcon sx={{ color: '#F4A28C' }} />
                    <Typography variant="body2">orders@newhighland.rw</Typography>
                  </Stack>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <LocationOnOutlinedIcon sx={{ color: '#F4A28C' }} />
                    <Typography variant="body2">Nyabugogo, Kigali, Rwanda</Typography>
                  </Stack>
                </Stack>
              </Grid>
            </Grid>
          </Paper>
        </Container>
      </Box>
    </Box>
  );
}
