import React, { useState, useEffect } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Stack, Button, IconButton, TextField,
  MenuItem, Divider, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatRWF, UNITS } from '../utils/constants';

export default function CartPage() {
  const { items, subtotal, deliveryFee, setDeliveryFee, estimatedTotal, updateQuantity, updateUnit, updateNotes, removeItem, addItem, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  // Quick custom item adder
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState(1);
  const [customUnit, setCustomUnit] = useState('kg');

  useEffect(() => {
    if (user) {
      setAddress((prev) => prev || user.address || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    api.get('/products')
      .then((res) => {
        if (res.data.deliveryFee !== undefined) setDeliveryFee(res.data.deliveryFee);
      })
      .catch(() => {});
  }, [setDeliveryFee]);

  const handleAddCustom = () => {
    if (!customName.trim()) return;
    addItem({ name: customName.trim(), estimated_price: 0, category_name: 'Custom Request', unit: customUnit }, customQty, customUnit);
    setCustomName('');
    setCustomQty(1);
    showToast('Added custom item to your shopping list');
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (user.role !== 'CUSTOMER') {
      setError('Orders can only be placed from a Customer account. Please sign in as a Customer.');
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (!address.trim() || !phone.trim()) {
      setError('Please enter your delivery address and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map((it) => ({
          product_id: it.product_id,
          product_name: it.product_name,
          category_name: it.category_name,
          quantity: it.quantity,
          unit: it.unit,
          estimated_unit_price: it.estimated_unit_price,
          notes: it.notes,
        })),
        delivery_address: address.trim(),
        customer_phone: phone.trim(),
        special_instructions: instructions.trim(),
      });
      clearCart();
      setPlacedOrder(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ bgcolor: '#FAF7F2', minHeight: '75vh', py: { xs: 4, md: 6 } }}>
      <Container maxWidth="xl">
        <Typography variant="h2" color="primary.main" mb={1} sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' } }}>
          Shopping Cart &amp; Checkout
        </Typography>
        <Typography color="text.secondary" mb={4}>
          Review your fresh shopping list, adjust units or quantities, and submit your order.
        </Typography>

        <Grid container spacing={4}>
          {/* Left: Cart Items + Custom Shopping List Entry */}
          <Grid item xs={12} lg={8}>
            {items.length === 0 ? (
              <Paper sx={{ p: 6, textAlign: 'center', mb: 3 }}>
                <ShoppingCartOutlinedIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
                <Typography variant="h5" color="primary.main" mb={1}>
                  Your shopping cart is empty
                </Typography>
                <Typography color="text.secondary" mb={3}>
                  Browse our fresh fruits, vegetables, and quality meat or add a custom item below.
                </Typography>
                <Button component={Link} to="/shop" variant="contained" color="warning">
                  Browse Fresh Products
                </Button>
              </Paper>
            ) : (
              <Stack spacing={2} mb={3}>
                {items.map((item) => (
                  <Paper key={item.key} elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={3} sm={2}>
                        <Box
                          component="img"
                          src={item.image_url || '/images/cat-vegetables.jpg'}
                          alt={item.product_name}
                          sx={{ width: '100%', height: 76, objectFit: 'cover', borderRadius: 2.5 }}
                          onError={(e) => { e.currentTarget.src = '/images/cat-vegetables.jpg'; }}
                        />
                      </Grid>
                      <Grid item xs={9} sm={4}>
                        <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                          {item.product_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {item.category_name} · {item.estimated_unit_price > 0 ? `${formatRWF(item.estimated_unit_price)} / ${item.unit}` : 'Market price on purchase'}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <IconButton size="small" onClick={() => updateQuantity(item.key, Math.max(0.5, item.quantity - 0.5))}>
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <TextField
                            size="small"
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.key, e.target.value)}
                            inputProps={{ min: 0.25, step: 0.25, style: { textAlign: 'center', width: 52, padding: '6px 4px' } }}
                          />
                          <IconButton size="small" onClick={() => updateQuantity(item.key, item.quantity + 0.5)}>
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <TextField
                          select
                          size="small"
                          value={item.unit}
                          onChange={(e) => updateUnit(item.key, e.target.value)}
                          sx={{ mt: 1, minWidth: 110 }}
                        >
                          {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                        </TextField>
                      </Grid>
                      <Grid item xs={4} sm={2} textAlign="right">
                        <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                          {item.estimated_unit_price > 0 ? formatRWF(item.estimated_unit_price * item.quantity) : 'TBD'}
                        </Typography>
                      </Grid>
                      <Grid item xs={2} sm={1} textAlign="right">
                        <IconButton color="error" onClick={() => removeItem(item.key)} aria-label="Remove item">
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="Optional note for this item (e.g., ripe, peeled, lean cut)..."
                          value={item.notes || ''}
                          onChange={(e) => updateNotes(item.key, e.target.value)}
                        />
                      </Grid>
                    </Grid>
                  </Paper>
                ))}
              </Stack>
            )}

            {/* Add custom shopping-list item */}
            <Paper elevation={0} sx={{ p: 3, border: '1px dashed rgba(27,67,50,0.28)', borderRadius: 4, bgcolor: '#FFFFFF' }}>
              <Typography variant="subtitle1" fontWeight={700} color="primary.main" mb={0.5}>
                Need something not listed? Add it to your shopping list
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                Our purchasing agent will source it for you and confirm the final selling price via our admin team.
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={5}>
                  <TextField
                    fullWidth
                    label="Product Name"
                    placeholder="e.g., Fresh Coriander, Passion Fruits"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                  />
                </Grid>
                <Grid item xs={6} sm={2.5}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Qty"
                    value={customQty}
                    onChange={(e) => setCustomQty(Math.max(0.25, Number(e.target.value) || 1))}
                  />
                </Grid>
                <Grid item xs={6} sm={2.5}>
                  <TextField
                    select
                    fullWidth
                    label="Unit"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                  >
                    {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={2}>
                  <Button fullWidth variant="outlined" color="primary" onClick={handleAddCustom} sx={{ py: 1 }}>
                    Add
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Right: Order Summary & Checkout Form */}
          <Grid item xs={12} lg={4}>
            <Paper
              component="form"
              onSubmit={handlePlaceOrder}
              elevation={0}
              sx={{ p: 3, borderRadius: 4, border: '1px solid rgba(27,67,50,0.08)', position: { lg: 'sticky' }, top: 96 }}
            >
              <Typography variant="h6" color="primary.main" mb={2}>
                Delivery &amp; Order Summary
              </Typography>

              {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

              <Stack spacing={2} mb={2.5}>
                <TextField
                  fullWidth
                  required
                  label="Delivery Address"
                  placeholder="e.g., KG 15 Ave, Kacyiru, Kigali"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
                <TextField
                  fullWidth
                  required
                  label="Phone Number (WhatsApp preferred)"
                  placeholder="+250788..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Special Order Instructions"
                  placeholder="Gate color, preferred delivery time, ripeness preference..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </Stack>

              <Divider sx={{ my: 2 }} />
              <Stack spacing={1.2} mb={2.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">Subtotal</Typography>
                  <Typography fontWeight={600}>{formatRWF(subtotal)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">Delivery Fee</Typography>
                  <Typography fontWeight={600}>{items.length > 0 ? formatRWF(deliveryFee) : formatRWF(0)}</Typography>
                </Stack>
                <Divider />
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                    Order Total
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="warning.main">
                    {formatRWF(estimatedTotal)}
                  </Typography>
                </Stack>
              </Stack>

              <Alert severity="success" icon={<WhatsAppIcon fontSize="small" />} sx={{ mb: 2.5, borderRadius: 2 }}>
                Your order triggers an instant notification to our team so we can process and deliver it right away.
              </Alert>

              <Button
                fullWidth
                type="submit"
                variant="contained"
                color="warning"
                size="large"
                disabled={submitting || items.length === 0}
                sx={{ py: 1.4, fontSize: '1rem' }}
              >
                {submitting ? 'Submitting Order...' : user ? 'Submit Order' : 'Sign In & Submit Order'}
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      {/* Confirmation Dialog */}
      <Dialog open={Boolean(placedOrder)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ textAlign: 'center', pt: 4 }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 64, color: 'secondary.main', mb: 1 }} />
          <Typography variant="h5" fontWeight={800} color="primary.main">
            Order {placedOrder?.order?.order_ref} Placed!
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', px: 4 }}>
          <Alert severity="success" sx={{ mb: 2, textAlign: 'left', borderRadius: 2 }}>
            Your order has been received successfully. Please wait while our team prepares your order.
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Order total: <strong>{formatRWF(placedOrder?.order?.final_total || placedOrder?.order?.estimated_total)}</strong>.
            You can track every step of your order in real time from your dashboard.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 4, gap: 1.5 }}>
          <Button variant="outlined" onClick={() => { setPlacedOrder(null); navigate('/shop'); }}>
            Continue Shopping
          </Button>
          <Button
            variant="contained"
            color="warning"
            onClick={() => {
              const orderId = placedOrder?.order?.id;
              setPlacedOrder(null);
              navigate(`/customer/orders/${orderId}`);
            }}
          >
            Track My Order
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
