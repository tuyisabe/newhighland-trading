import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Grid, TextField, InputAdornment, MenuItem,
  Chip, Stack, Slider, Paper, Skeleton, Button,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FavoriteIcon from '@mui/icons-material/Favorite';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useLiveUpdates } from '../hooks/useLiveUpdates';
import { formatRWF } from '../utils/constants';

export default function ShopPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState(initialCat);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [priceRange, setPriceRange] = useState([0, 10000]);
  const [likedOnly, setLikedOnly] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all';
    setCategory(paramCat);
  }, [searchParams]);

  const loadCategories = useCallback(() => {
    api.get('/products/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const loadProducts = useCallback((showLoader = false) => {
    if (showLoader) setLoading(true);
    const params = {
      category,
      search: search.trim() || undefined,
      minPrice: priceRange[0],
      maxPrice: priceRange[1],
      sort,
    };
    api.get('/products', { params })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, search, priceRange, sort]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts(true);
  }, [loadProducts]);

  useLiveUpdates(['products'], () => {
    loadCategories();
    loadProducts(false);
  });

  const selectCategory = (slug) => {
    setCategory(slug);
    if (slug === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ category: slug });
    }
  };

  return (
    <Box sx={{ bgcolor: '#FAF7F2', minHeight: '75vh', py: { xs: 4, md: 6 } }}>
      <Container maxWidth="xl">
        <Box mb={4}>
          <Typography variant="overline" color="secondary.main" fontWeight={800} letterSpacing="0.12em">
            {t('fresh_market_catalog')}
          </Typography>
          <Typography variant="h2" color="primary.main" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
            {category === 'all'
              ? t('all_fresh_products')
              : category === 'fruits'
              ? t('cat_fresh_fruits')
              : category === 'vegetables'
              ? t('cat_fresh_vegetables')
              : t('cat_quality_meat')}
          </Typography>
          <Typography color="text.secondary" mt={0.5}>
            {t('shop_subtitle')}
          </Typography>
        </Box>

        <Paper elevation={0} sx={{ p: 2.5, mb: 4, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder={t('search_placeholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                Price Range: {formatRWF(priceRange[0])} – {formatRWF(priceRange[1])}
              </Typography>
              <Slider
                value={priceRange}
                min={0}
                max={10000}
                step={500}
                onChange={(_, val) => setPriceRange(val)}
                color="secondary"
              />
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <TextField
                select
                fullWidth
                label="Sort By"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <MenuItem value="featured">Featured First</MenuItem>
                <MenuItem value="price_asc">Price: Low to High</MenuItem>
                <MenuItem value="price_desc">Price: High to Low</MenuItem>
                <MenuItem value="name_asc">Name: A – Z</MenuItem>
              </TextField>
            </Grid>
          </Grid>

          <Stack direction="row" spacing={1} mt={2.5} flexWrap="wrap" useFlexGap>
            <Chip
              label={t('all_categories')}
              clickable
              color={category === 'all' ? 'primary' : 'default'}
              onClick={() => selectCategory('all')}
            />
            {categories.map((cat) => (
              <Chip
                key={cat.id}
                label={`${cat.name} (${cat.product_count})`}
                clickable
                color={category === cat.slug ? 'primary' : 'default'}
                onClick={() => selectCategory(cat.slug)}
              />
            ))}
            {user && (
              <Chip
                icon={<FavoriteIcon sx={{ fontSize: 16, color: likedOnly ? '#FFFFFF !important' : '#E11D48' }} />}
                label="Liked Products"
                clickable
                onClick={() => setLikedOnly((v) => !v)}
                sx={{
                  bgcolor: likedOnly ? '#E11D48' : 'rgba(225,29,72,0.08)',
                  color: likedOnly ? '#FFFFFF' : '#E11D48',
                  fontWeight: 700,
                }}
              />
            )}
          </Stack>
        </Paper>

        {loading ? (
          <Grid container spacing={{ xs: 1.5, sm: 2 }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <Grid item xs={6} sm={4} md={3} lg={2} key={i}>
                <Skeleton variant="rounded" height={220} sx={{ borderRadius: 3 }} />
              </Grid>
            ))}
          </Grid>
        ) : products.length === 0 ? (
          <Paper sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h6" color="primary.main" mb={1}>
              No matching products found
            </Typography>
            <Typography color="text.secondary" mb={3}>
              Try widening your price range or clearing your search filter.
            </Typography>
            <Button
              variant="outlined"
              onClick={() => {
                setSearch('');
                setPriceRange([0, 10000]);
                selectCategory('all');
              }}
            >
              Reset Filters
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={{ xs: 1.5, sm: 2 }}>
            {(likedOnly ? products.filter((p) => p.liked_by_me) : products).map((prod) => (
              <Grid item xs={6} sm={4} md={3} lg={2} key={prod.id}>
                <ProductCard
                  product={prod}
                  onLikeChange={(pid, liked, likeCount) =>
                    setProducts((prev) =>
                      prev.map((item) =>
                        item.id === pid ? { ...item, liked_by_me: liked, like_count: likeCount } : item
                      )
                    )
                  }
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </Box>
  );
}
