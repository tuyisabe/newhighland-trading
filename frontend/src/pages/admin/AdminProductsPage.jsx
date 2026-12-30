import React, { useEffect, useState, useCallback } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Button, Stack, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Grid, FormControlLabel, Switch, Avatar, IconButton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import StarIcon from '@mui/icons-material/Star';
import DashboardLayout from '../../components/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import { formatRWF, UNITS } from '../../utils/constants';

const EMPTY_FORM = {
  id: null,
  name: '',
  category_id: '',
  description: '',
  estimated_price: '',
  unit: 'kg',
  stock_status: 'IN_STOCK',
  is_available: true,
  is_featured: false,
  is_active: true,
  image_url: '',
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(() => {
    api.get('/products', { params: { includeInactive: 'true' } }).then((r) => setProducts(r.data.products || [])).catch(() => {});
    api.get('/products/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useLiveUpdates(['products'], loadData);

  const openAdd = () => {
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id || '' });
    setImageFile(null);
    setOpen(true);
  };

  const openEdit = (p) => {
    setForm({
      id: p.id,
      name: p.name,
      category_id: p.category_id,
      description: p.description || '',
      estimated_price: p.estimated_price,
      unit: p.unit,
      stock_status: p.stock_status,
      is_available: Boolean(p.is_available),
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active),
      image_url: p.image_url || '',
    });
    setImageFile(null);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.category_id || form.estimated_price === '') {
      showToast('Name, category, and price are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'id' || v === null) return;
        fd.append(k, String(v));
      });
      if (imageFile) fd.append('image', imageFile);

      if (form.id) {
        await api.put(`/products/${form.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Product updated!');
      } else {
        await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('New product added!');
      }
      setOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (p) => {
    if (!window.confirm(`Deactivate "${p.name}"?`)) return;
    await api.delete(`/products/${p.id}`);
    showToast('Product deactivated.', 'info');
    loadData();
  };

  return (
    <DashboardLayout
      title="Product Management"
      subtitle="Add, edit, price, feature, and manage fresh produce availability"
      roleLabel="ADMIN CONTROL CENTER"
      navItems={ADMIN_NAV}
    >
      <Stack direction="row" justifyContent="flex-end" mb={2.5}>
        <Button variant="contained" color="warning" startIcon={<AddIcon />} onClick={openAdd}>
          Add New Product
        </Button>
      </Stack>

      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid rgba(27,67,50,0.08)', borderRadius: 4 }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Product</strong></TableCell>
                <TableCell><strong>Category</strong></TableCell>
                <TableCell><strong>Official Price</strong></TableCell>
                <TableCell><strong>Availability</strong></TableCell>
                <TableCell><strong>Featured</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="right"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} hover sx={{ opacity: p.is_active ? 1 : 0.55 }}>
                  <TableCell>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar variant="rounded" src={p.image_url} alt={p.name} sx={{ width: 44, height: 44 }} />
                      <strong>{p.name}</strong>
                    </Stack>
                  </TableCell>
                  <TableCell>{p.category_name}</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>{formatRWF(p.estimated_price)} / {p.unit}</TableCell>
                  <TableCell>
                    <Chip
                      label={p.stock_status.replace(/_/g, ' ')}
                      size="small"
                      color={p.stock_status === 'IN_STOCK' ? 'success' : p.stock_status === 'LOW_STOCK' ? 'warning' : 'error'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {p.is_featured ? <StarIcon sx={{ color: '#F48C06' }} fontSize="small" /> : '—'}
                  </TableCell>
                  <TableCell>
                    <Chip label={p.is_active ? 'Active' : 'Inactive'} size="small" color={p.is_active ? 'primary' : 'default'} />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton size="small" color="primary" onClick={() => openEdit(p)}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    {Boolean(p.is_active) && (
                      <IconButton size="small" color="error" onClick={() => handleDeactivate(p)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{form.id ? 'Edit Product' : 'Add New Product'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} mt={0.5}>
            <Grid item xs={12} sm={7}>
              <TextField fullWidth required label="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={5}>
              <TextField select fullWidth required label="Category" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth required type="number" label="Price (RWF)" value={form.estimated_price} onChange={(e) => setForm({ ...form, estimated_price: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField select fullWidth label="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField select fullWidth label="Stock Status" value={form.stock_status} onChange={(e) => setForm({ ...form, stock_status: e.target.value })}>
                <MenuItem value="IN_STOCK">In Stock</MenuItem>
                <MenuItem value="LOW_STOCK">Low Stock</MenuItem>
                <MenuItem value="OUT_OF_STOCK">Out of Stock</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={3} label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Button fullWidth component="label" variant="outlined" startIcon={<UploadFileIcon />} sx={{ height: 40 }}>
                {imageFile ? imageFile.name : 'Upload Product Image'}
                <input type="file" accept="image/*" hidden onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </Button>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Or Image URL" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <FormControlLabel control={<Switch checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />} label="Available" />
                <FormControlLabel control={<Switch checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />} label="Feature on Homepage" />
                {form.id && (
                  <FormControlLabel control={<Switch checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />} label="Active" />
                )}
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" color="warning" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving...' : 'Save Product'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
