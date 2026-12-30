import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Container, Grid, Typography, Button, Chip, Stack, TextField, MenuItem,
  Paper, Divider, Skeleton, Breadcrumbs, Link as MuiLink, Alert,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import { useLiveUpdates } from '../hooks/useLiveUpdates';
import { formatRWF, UNITS } from '../utils/constants';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('kg');
  const [notes, setNotes] = useState('');

  const loadProduct = useCallback((resetFields = false) => {
    if (resetFields) setLoading(true);
    api.get(`/products/${idOrSlug}`)
      .then((res) => {
        setProduct(res.data.product);
        setRelated(res.data.related || []);
        if (resetFields) {
          setUnit(res.data.product?.unit || 'kg');
          setQuantity(1);
          setNotes('');
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  useEffect(() => {
    loadProduct(true);
  }, [loadProduct]);

  useLiveUpdates(['products'], () => loadProduct(false));

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Skeleton variant="rounded" height={420} sx={{ borderRadius: 4 }} />
      </Container>
    );
  }

  if (!product) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" color="primary.main" mb={2}>Product not found</Typography>
        <Button component={Link} to="/shop" variant="contained" startIcon={<ArrowBackIcon />}>
          Back to Shop
        </Button>
      </Container>
    );
  }

  const available = Boolean(product.is_available) && product.stock_status !== 'OUT_OF_STOCK';

  const handleAdd = () => {
    addItem(product, quantity, unit, notes);
    showToast(`Added ${quantity} ${unit} of ${product.name} to your cart`);
  };

  const handleLike = async () => {
    if (!user) {
      showToast('Please sign in to like products.', 'info');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/products/${product.id}/like`);
      setProduct((p) => ({ ...p, liked_by_me: data.liked, like_count: data.like_count }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Box sx={{ bgcolor: '#FAF7F2', py: { xs: 4, md: 6 } }}>
      <Container maxWidth="xl">
        <Breadcrumbs sx={{ mb: 3 }}>
          <MuiLink component={Link} to="/" underline="hover" color="text.secondary">Home</MuiLink>
          <MuiLink component={Link} to="/shop" underline="hover" color="text.secondary">Shop</MuiLink>
          <MuiLink component={Link} to={`/shop?category=${product.category_slug}`} underline="hover" color="text.secondary">
            {product.category_name}
          </MuiLink>
          <Typography color="primary.main" fontWeight={600}>{product.name}</Typography>
        </Breadcrumbs>

        <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4.5 }, borderRadius: 5, border: '1px solid rgba(27,67,50,0.08)' }}>
          <Grid container spacing={5} alignItems="center">
            <Grid item xs={12} md={6}>
              <Box
                component="img"
                src={product.image_url || '/images/cat-vegetables.jpg'}
                alt={product.name}
                sx={{
                  width: '100%',
                  maxHeight: 440,
                  objectFit: 'cover',
                  borderRadius: 4,
                  bgcolor: '#F3EFE7',
                }}
                onError={(e) => { e.currentTarget.src = '/images/cat-vegetables.jpg'; }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Chip label={product.category_name} color="primary" size="small" />
                <Button
                  size="small"
                  variant={product.liked_by_me ? 'contained' : 'outlined'}
                  startIcon={product.liked_by_me ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                  onClick={handleLike}
                  sx={{
                    borderRadius: 999,
                    bgcolor: product.liked_by_me ? '#E11D48' : 'transparent',
                    borderColor: '#E11D48',
                    color: product.liked_by_me ? '#FFFFFF' : '#E11D48',
                    '&:hover': { bgcolor: product.liked_by_me ? '#BE123C' : 'rgba(225,29,72,0.08)' },
                  }}
                >
                  {product.liked_by_me ? 'Liked' : 'Like'}{Number(product.like_count) > 0 ? ` (${product.like_count})` : ''}
                </Button>
              </Stack>

              <Typography variant="h2" mb={1.5} sx={{ color: '#111827', fontSize: { xs: '1.9rem', md: '2.5rem' } }}>
                {product.name}
              </Typography>

              <Stack direction="row" alignItems="baseline" spacing={1} mb={3}>
                <Typography variant="h4" color="warning.main" fontWeight={800}>
                  {formatRWF(product.estimated_price)}
                </Typography>
                <Typography color="text.secondary">
                  / {product.unit}
                </Typography>
              </Stack>

              <Grid container spacing={2} mb={2.5}>
                <Grid item xs={6} sm={4}>
                  <TextField
                    fullWidth
                    label="Quantity"
                    type="number"
                    inputProps={{ min: 0.25, step: 0.25 }}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(0.25, Number(e.target.value) || 0.25))}
                  />
                </Grid>
                <Grid item xs={6} sm={4}>
                  <TextField
                    select
                    fullWidth
                    label="Unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    {UNITS.map((u) => (
                      <MenuItem key={u} value={u}>{u}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box sx={{ bgcolor: '#FAF7F2', px: 2, py: 1, borderRadius: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <Typography variant="caption" color="text.secondary">Line Total</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                      {formatRWF(Number(product.estimated_price) * Number(quantity))}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              <TextField
                fullWidth
                label="Item Preference / Note (optional)"
                placeholder="e.g., ripe and firm, cut lean, medium size..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                sx={{ mb: 3 }}
              />

              <Button
                fullWidth
                size="large"
                variant="contained"
                color="warning"
                startIcon={<AddShoppingCartIcon />}
                onClick={handleAdd}
                sx={{ py: 1.5, fontSize: '1rem' }}
              >
                Add to Shopping Cart
              </Button>

              <Divider sx={{ my: 3 }} />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <VerifiedOutlinedIcon color="secondary" fontSize="small" />
                  <Typography variant="caption" fontWeight={600}>Freshly hand-selected daily</Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <LocalShippingOutlinedIcon color="secondary" fontSize="small" />
                  <Typography variant="caption" fontWeight={600}>Same-day Kigali delivery</Typography>
                </Stack>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

        {related.length > 0 && (
          <Box mt={7}>
            <Typography variant="h4" color="primary.main" mb={3}>
              You May Also Like
            </Typography>
            <Grid container spacing={{ xs: 1.5, sm: 2 }}>
              {related.map((p) => (
                <Grid item xs={6} sm={4} md={3} lg={2} key={p.id}>
                  <ProductCard product={p} />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Container>
    </Box>
  );
}
