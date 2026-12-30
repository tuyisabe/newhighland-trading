import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, TextField, Button, Stack, Avatar, Alert,
} from '@mui/material';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import api from '../api/client';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      setSuccess(data.message);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ bgcolor: '#FAF7F2', py: { xs: 5, md: 8 } }}>
      <Container maxWidth="lg">
        <Box textAlign="center" maxWidth={620} mx="auto" mb={6}>
          <Typography variant="overline" color="secondary.main" fontWeight={800} letterSpacing="0.12em">
            Get In Touch
          </Typography>
          <Typography variant="h2" color="primary.main" mb={1.5} sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
            Contact Newhighland Service &amp; Trading
          </Typography>
          <Typography color="text.secondary">
            Questions about an order, wholesale supply, or delivery areas? Our team is here to help.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          <Grid item xs={12} md={5}>
            <Paper elevation={0} sx={{ p: 4, bgcolor: '#1B4332', color: '#FFFFFF', borderRadius: 4, height: '100%' }}>
              <Typography variant="h5" mb={3}>Contact Information</Typography>
              <Stack spacing={3}>
                {[
                  { icon: <LocationOnOutlinedIcon />, title: 'Location', text: 'Nyabugogo, Kigali, Rwanda' },
                  { icon: <PhoneOutlinedIcon />, title: 'Phone & Support', text: '+250 788 826 615' },
                  { icon: <WhatsAppIcon />, title: 'WhatsApp Orders', text: '+250 788 826 615' },
                  { icon: <EmailOutlinedIcon />, title: 'Email', text: 'orders@newhighland.rw' },
                  { icon: <AccessTimeOutlinedIcon />, title: 'Operating Hours', text: 'Monday – Sunday, 7:00 AM – 8:00 PM' },
                ].map((info) => (
                  <Stack direction="row" spacing={2} alignItems="flex-start" key={info.title}>
                    <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.14)', color: '#F4A28C' }}>{info.icon}</Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700}>{info.title}</Typography>
                      <Typography variant="body2" sx={{ color: '#C5DDD0' }}>{info.text}</Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} md={7}>
            <Paper component="form" onSubmit={handleSubmit} elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)' }}>
              <Typography variant="h5" color="primary.main" mb={3}>Send Us a Message</Typography>
              {success && <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2 }}>{success}</Alert>}
              {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>{error}</Alert>}
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth required label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth required type="email" label="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth required label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    required
                    multiline
                    rows={5}
                    label="How can we help you?"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button type="submit" variant="contained" color="warning" size="large" disabled={submitting} sx={{ px: 4 }}>
                    {submitting ? 'Sending...' : 'Send Message'}
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
