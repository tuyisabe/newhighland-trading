import React, { useEffect, useState } from 'react';
import {
  Grid, Paper, Typography, Stack, Button, TextField, MenuItem, IconButton,
  Divider, Dialog, DialogTitle, DialogContent, DialogActions, List, ListItem, ListItemText,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { CUSTOMER_NAV } from './CustomerDashboard';
import api from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { UNITS } from '../../utils/constants';

export default function ShoppingListsPage() {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [lists, setLists] = useState([]);
  const [products, setProducts] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [itemDrafts, setItemDrafts] = useState({});

  const loadData = () => {
    api.get('/shopping-lists').then((r) => setLists(r.data.lists || [])).catch(() => {});
    api.get('/products').then((r) => setProducts(r.data.products || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateList = async () => {
    if (!newName.trim()) return;
    try {
      await api.post('/shopping-lists', { name: newName.trim(), notes: newNotes.trim() });
      setNewName('');
      setNewNotes('');
      setCreateOpen(false);
      showToast('Shopping list created!');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteList = async (listId) => {
    if (!window.confirm('Delete this shopping list?')) return;
    await api.delete(`/shopping-lists/${listId}`);
    showToast('Shopping list deleted.', 'info');
    loadData();
  };

  const handleAddItem = async (listId) => {
    const draft = itemDrafts[listId] || { product_id: '', custom_name: '', quantity: 1, unit: 'kg' };
    if (!draft.product_id && !draft.custom_name?.trim()) return;
    try {
      await api.post(`/shopping-lists/${listId}/items`, {
        product_id: draft.product_id || null,
        custom_name: draft.custom_name,
        quantity: Number(draft.quantity) || 1,
        unit: draft.unit || 'kg',
      });
      setItemDrafts((prev) => ({ ...prev, [listId]: { product_id: '', custom_name: '', quantity: 1, unit: 'kg' } }));
      loadData();
      showToast('Item added to list');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveItem = async (listId, itemId) => {
    await api.delete(`/shopping-lists/${listId}/items/${itemId}`);
    loadData();
  };

  const loadIntoCart = (list) => {
    if (!list.items?.length) {
      showToast('Add at least one item to the list first.', 'warning');
      return;
    }
    for (const it of list.items) {
      addItem(
        {
          id: it.product_id,
          name: it.custom_name,
          category_name: it.category_name || 'Shopping List',
          image_url: it.image_url || '/images/cat-vegetables.jpg',
          estimated_price: it.estimated_price || 0,
          unit: it.unit,
        },
        it.quantity,
        it.unit,
        it.notes || ''
      );
    }
    showToast(`Added ${list.items.length} item(s) from "${list.name}" to your cart!`);
    navigate('/cart');
  };

  return (
    <DashboardLayout
      title="My Shopping Lists"
      subtitle="Save recurring grocery lists and reorder in one click"
      roleLabel="CUSTOMER PORTAL"
      navItems={CUSTOMER_NAV}
    >
      <Stack direction="row" justifyContent="flex-end" mb={3}>
        <Button variant="contained" color="warning" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
          New Shopping List
        </Button>
      </Stack>

      <Grid container spacing={3}>
        {lists.map((list) => {
          const draft = itemDrafts[list.id] || { product_id: '', custom_name: '', quantity: 1, unit: 'kg' };
          return (
            <Grid item xs={12} md={6} key={list.id}>
              <Paper elevation={0} sx={{ p: 3, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4, height: '100%' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                  <div>
                    <Typography variant="h6" color="primary.main">{list.name}</Typography>
                    {list.notes && <Typography variant="caption" color="text.secondary">{list.notes}</Typography>}
                  </div>
                  <IconButton color="error" size="small" onClick={() => handleDeleteList(list.id)}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                <List dense disablePadding>
                  {(list.items || []).map((it) => (
                    <ListItem
                      key={it.id}
                      disableGutters
                      secondaryAction={
                        <IconButton edge="end" size="small" onClick={() => handleRemoveItem(list.id, it.id)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      }
                    >
                      <ListItemText
                        primary={`${it.custom_name} — ${it.quantity} ${it.unit}`}
                        secondary={it.notes || (it.estimated_price ? `${Number(it.estimated_price).toLocaleString()} RWF/${it.unit} est.` : 'Custom item')}
                      />
                    </ListItem>
                  ))}
                  {(!list.items || list.items.length === 0) && (
                    <Typography variant="body2" color="text.secondary" py={1}>No items yet. Add products below.</Typography>
                  )}
                </List>

                <Divider sx={{ my: 2 }} />
                <Grid container spacing={1} alignItems="center" mb={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Choose Product"
                      value={draft.product_id}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === Number(e.target.value));
                        setItemDrafts((prev) => ({
                          ...prev,
                          [list.id]: { ...draft, product_id: e.target.value, custom_name: prod?.name || '', unit: prod?.unit || draft.unit },
                        }));
                      }}
                    >
                      <MenuItem value="">— Custom Item —</MenuItem>
                      {products.map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                    </TextField>
                  </Grid>
                  {!draft.product_id && (
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Custom Item Name"
                        value={draft.custom_name}
                        onChange={(e) => setItemDrafts((prev) => ({ ...prev, [list.id]: { ...draft, custom_name: e.target.value } }))}
                      />
                    </Grid>
                  )}
                  <Grid item xs={4} sm={3}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Qty"
                      value={draft.quantity}
                      onChange={(e) => setItemDrafts((prev) => ({ ...prev, [list.id]: { ...draft, quantity: e.target.value } }))}
                    />
                  </Grid>
                  <Grid item xs={4} sm={3}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Unit"
                      value={draft.unit}
                      onChange={(e) => setItemDrafts((prev) => ({ ...prev, [list.id]: { ...draft, unit: e.target.value } }))}
                    >
                      {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={4} sm={12}>
                    <Button fullWidth size="small" variant="outlined" onClick={() => handleAddItem(list.id)}>
                      + Add Item
                    </Button>
                  </Grid>
                </Grid>

                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  startIcon={<AddShoppingCartIcon />}
                  onClick={() => loadIntoCart(list)}
                >
                  Load All Items Into Cart
                </Button>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Create Shopping List</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField fullWidth label="List Name" placeholder="e.g., Weekly Kitchen Restock" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <TextField fullWidth label="Notes (optional)" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleCreateList}>Create</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
