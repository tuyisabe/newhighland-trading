import React from 'react';
import { Box, Container, Typography, Grid, Paper, Stack, Avatar, Button, Chip } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import EcoIcon from '@mui/icons-material/Spa';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import AgricultureOutlinedIcon from '@mui/icons-material/AgricultureOutlined';
import { Link } from 'react-router-dom';

const SERVICES = [
  { icon: <EcoIcon />, title: 'Fresh Fruits', desc: 'Supplying a variety of fresh and quality fruits.' },
  { icon: <EcoIcon />, title: 'Fresh Vegetables', desc: 'Providing vegetables for homes, restaurants, hotels and institutions.' },
  { icon: <RestaurantOutlinedIcon />, title: 'Meat Products', desc: 'Supplying quality meat products according to customer requirements.' },
  { icon: <AgricultureOutlinedIcon />, title: 'Agricultural Products', desc: 'Providing different agricultural products to meet market demand.' },
  { icon: <LocalShippingOutlinedIcon />, title: 'Food Delivery', desc: 'Reliable sourcing and delivery services for our customers.' },
];

const COMMITMENTS = [
  'Providing fresh and quality products.',
  'Offering reliable and timely deliveries.',
  'Maintaining competitive and fair prices.',
  'Building long-term customer relationships.',
  'Supporting local agricultural trade and food distribution.',
];

export default function AboutPage() {
  return (
    <Box sx={{ bgcolor: '#FAF7F2', py: { xs: 5, md: 8 } }}>
      <Container maxWidth="lg">
        {/* Intro */}
        <Grid container spacing={5} alignItems="center" mb={7}>
          <Grid item xs={12} md={6}>
            <Chip
              label="Fresh • Quality • Reliable Supply"
              color="primary"
              size="small"
              sx={{ mb: 2, fontWeight: 700 }}
            />
            <Typography variant="h2" color="primary.main" mb={2} sx={{ fontSize: { xs: '1.9rem', md: '2.55rem' } }}>
              New Highland Service and Trading Ltd
            </Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.8, mb: 2 }}>
              <strong>New Highland Service and Trading Ltd</strong> is a food supply and agricultural products company based in <strong>Kigali, Rwanda</strong>, committed to delivering fresh, high-quality and reliable food products to customers.
            </Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.8, mb: 3 }}>
              Our company specializes in supplying fresh fruits, vegetables, meat and other agricultural products to <strong>hotels, restaurants, schools, businesses and households</strong>. We understand the importance of freshness, quality, timely delivery and customer satisfaction, and we strive to build strong relationships with our customers and suppliers while ensuring that every delivery meets expectations.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button component={Link} to="/shop" variant="contained" color="warning" size="large">
                Order Today
              </Button>
              <Button component={Link} to="/contact" variant="outlined" color="primary" size="large">
                Talk to Our Team
              </Button>
            </Stack>
          </Grid>
          <Grid item xs={12} md={6}>
            <Box
              component="img"
              src="/images/cat-vegetables.jpg"
              alt="New Highland fresh food and agricultural products"
              sx={{ width: '100%', borderRadius: 5, boxShadow: '0 20px 45px rgba(27,67,50,0.14)' }}
            />
          </Grid>
        </Grid>

        {/* Vision & Mission */}
        <Grid container spacing={3} mb={6}>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3.5, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
              <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
                <Avatar sx={{ bgcolor: 'rgba(64,145,108,0.14)', color: 'primary.main' }}>
                  <VisibilityOutlinedIcon />
                </Avatar>
                <Typography variant="h5" color="primary.main">Our Vision</Typography>
              </Stack>
              <Typography color="text.secondary" lineHeight={1.75}>
                To become one of Rwanda&apos;s most trusted and recognized suppliers of fresh food and agricultural products, known for quality, reliability and excellent customer service.
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3.5, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
              <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
                <Avatar sx={{ bgcolor: 'rgba(231,111,81,0.14)', color: '#E76F51' }}>
                  <FlagOutlinedIcon />
                </Avatar>
                <Typography variant="h5" color="primary.main">Our Mission</Typography>
              </Stack>
              <Typography color="text.secondary" lineHeight={1.75}>
                To provide customers with fresh, quality and affordable food products through reliable sourcing, efficient distribution and professional customer service.
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Main Services */}
        <Typography variant="h4" color="primary.main" mb={3}>Our Main Services</Typography>
        <Grid container spacing={2.5} mb={6}>
          {SERVICES.map((s) => (
            <Grid item xs={12} sm={6} md={4} key={s.title}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
                <Stack spacing={1.25}>
                  <Avatar sx={{ bgcolor: 'rgba(64,145,108,0.12)', color: 'primary.main' }}>{s.icon}</Avatar>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main">{s.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{s.desc}</Typography>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {/* Commitment & Company Message */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3.5, height: '100%', borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
              <Typography variant="h5" color="primary.main" mb={2}>Our Commitment</Typography>
              <Stack spacing={1.25}>
                {COMMITMENTS.map((c) => (
                  <Stack direction="row" spacing={1.25} alignItems="center" key={c}>
                    <CheckCircleOutlineIcon color="secondary" fontSize="small" />
                    <Typography variant="body2" color="text.secondary">{c}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3.5, height: '100%', borderRadius: 4, bgcolor: '#1B4332', color: '#FFFFFF' }}>
              <Typography variant="overline" sx={{ color: '#F4A28C' }} fontWeight={700}>
                A Message From Our Company
              </Typography>
              <Typography variant="h5" mt={0.5} mb={2}>
                Fresh • Quality • Reliable Supply
              </Typography>
              <Typography sx={{ color: '#DFECE5', lineHeight: 1.8, mb: 2.5 }}>
                At New Highland Service and Trading Ltd, we believe that good food begins with quality and trust. We are more than just a supplier; we aspire to be a reliable business partner that contributes to the success of our customers by ensuring access to fresh and quality products.
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#95D5B2' }}>
                ORDER TODAY — FRESHNESS DELIVERED TO YOUR DOOR.
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
