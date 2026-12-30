import React, { useState, useEffect } from 'react';
import {
  Card, CardMedia, CardContent, CardActions, Typography, Button, Box, Chip, Stack, IconButton,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { formatRWF } from '../utils/constants';

export default function ProductCard({ product, onLikeChange }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [liked, setLiked] = useState(Boolean(product.liked_by_me));
  const [likeCount, setLikeCount] = useState(Number(product.like_count) || 0);
  const [liking, setLiking] = useState(false);

  useEffect(() => {
    setLiked(Boolean(product.liked_by_me));
    setLikeCount(Number(product.like_count) || 0);
  }, [product.liked_by_me, product.like_count]);

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    showToast(`Added ${product.name} (1 ${product.unit}) to cart`);
  };

  const handleToggleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to like products.', 'info');
      navigate('/login');
      return;
    }
    if (liking) return;
    setLiking(true);
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
    try {
      const { data } = await api.post(`/products/${product.id}/like`);
      setLiked(Boolean(data.liked));
      setLikeCount(Number(data.like_count) || 0);
      if (onLikeChange) onLikeChange(product.id, data.liked, data.like_count);
    } catch (err) {
      setLiked(!nextLiked);
      setLikeCount((c) => Math.max(0, c + (nextLiked ? -1 : 1)));
      showToast(err.message, 'error');
    } finally {
      setLiking(false);
    }
  };

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid rgba(27, 67, 50, 0.08)',
        bgcolor: '#FFFFFF',
        transition: 'transform 0.22s ease, box-shadow 0.22s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: '0 12px 28px rgba(27, 67, 50, 0.12)',
        },
      }}
    >
      <Box
        component={Link}
        to={`/shop/${product.slug || product.id}`}
        sx={{ position: 'relative', display: 'block', overflow: 'hidden', bgcolor: '#FAF7F2' }}
      >
        <CardMedia
          component="img"
          image={product.image_url || '/images/cat-vegetables.jpg'}
          alt={product.name}
          sx={{
            height: 122,
            width: '100%',
            objectFit: 'cover',
            transition: 'transform 0.35s ease',
            '&:hover': { transform: 'scale(1.06)' },
          }}
          onError={(e) => {
            e.currentTarget.src = '/images/cat-vegetables.jpg';
          }}
        />
        <Chip
          label={product.category_name}
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            height: 20,
            bgcolor: 'rgba(255,255,255,0.92)',
            color: 'primary.main',
            backdropFilter: 'blur(6px)',
            fontWeight: 700,
            fontSize: '0.62rem',
            '& .MuiChip-label': { px: 0.9 },
          }}
        />

        <IconButton
          size="small"
          onClick={handleToggleLike}
          aria-label={liked ? 'Unlike product' : 'Like product'}
          sx={{
            position: 'absolute',
            top: 6,
            right: 6,
            bgcolor: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(6px)',
            color: liked ? '#E11D48' : '#52635A',
            width: 28,
            height: 28,
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            '&:hover': { bgcolor: '#FFFFFF', color: '#E11D48', transform: 'scale(1.08)' },
          }}
        >
          {liked ? <FavoriteIcon sx={{ fontSize: 16 }} /> : <FavoriteBorderIcon sx={{ fontSize: 16 }} />}
        </IconButton>
      </Box>

      <CardContent sx={{ flexGrow: 1, p: 1.4, pb: 0.8 }}>
        <Typography
          component={Link}
          to={`/shop/${product.slug || product.id}`}
          variant="subtitle2"
          sx={{
            fontSize: '0.86rem',
            fontWeight: 700,
            lineHeight: 1.3,
            color: '#111827',
            textDecoration: 'none',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: '2.2em',
            mb: 0.5,
            '&:hover': { color: 'secondary.main' },
          }}
        >
          {product.name}
        </Typography>

        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
          <Stack direction="row" alignItems="baseline" spacing={0.4}>
            <Typography
              variant="subtitle2"
              color="warning.main"
              fontWeight={800}
              sx={{ fontSize: '0.9rem' }}
            >
              {formatRWF(product.estimated_price)}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', fontWeight: 600 }}>
              / {product.unit}
            </Typography>
          </Stack>

          {likeCount > 0 && (
            <Stack direction="row" alignItems="center" spacing={0.3}>
              <FavoriteIcon sx={{ fontSize: 12, color: liked ? '#E11D48' : '#9CA3AF' }} />
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', fontWeight: 600 }}>
                {likeCount}
              </Typography>
            </Stack>
          )}
        </Stack>
      </CardContent>

      <CardActions sx={{ px: 1.4, pb: 1.4, pt: 0 }}>
        <Button
          fullWidth
          size="small"
          variant="contained"
          color="primary"
          startIcon={<AddShoppingCartIcon sx={{ fontSize: 15 }} />}
          onClick={handleAdd}
          sx={{
            borderRadius: '8px',
            py: 0.65,
            fontSize: '0.74rem',
            fontWeight: 700,
          }}
        >
          {t('add_to_cart')}
        </Button>
      </CardActions>
    </Card>
  );
}
