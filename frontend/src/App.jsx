import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage';
import CustomerOrderDetailPage from './pages/customer/CustomerOrderDetailPage';
import ShoppingListsPage from './pages/customer/ShoppingListsPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';

// Agent Pages
import AgentDashboard from './pages/agent/AgentDashboard';
import AgentOrdersPage from './pages/agent/AgentOrdersPage';
import AgentOrderWorkPage from './pages/agent/AgentOrderWorkPage';
import AgentSubmissionsPage from './pages/agent/AgentSubmissionsPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderReviewPage from './pages/admin/AdminOrderReviewPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminMessagesPage from './pages/admin/AdminMessagesPage';

function StorefrontLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', pb: { xs: 8.5, md: 0 } }}>
      <Navbar />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      <Footer />
      <MobileBottomNav />
    </Box>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Public Storefront Routes */}
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:idOrSlug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<AuthPage defaultMode="login" />} />
          <Route path="/register" element={<AuthPage defaultMode="register" />} />
        </Route>

        {/* Customer Dashboard Routes */}
        <Route path="/customer" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/customer/orders" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerOrdersPage /></ProtectedRoute>} />
        <Route path="/customer/orders/:id" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerOrderDetailPage /></ProtectedRoute>} />
        <Route path="/customer/lists" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><ShoppingListsPage /></ProtectedRoute>} />
        <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerProfilePage /></ProtectedRoute>} />

        {/* Agent Dashboard Routes */}
        <Route path="/agent" element={<ProtectedRoute allowedRoles={['AGENT']}><AgentDashboard /></ProtectedRoute>} />
        <Route path="/agent/orders" element={<ProtectedRoute allowedRoles={['AGENT']}><AgentOrdersPage /></ProtectedRoute>} />
        <Route path="/agent/orders/:id" element={<ProtectedRoute allowedRoles={['AGENT']}><AgentOrderWorkPage /></ProtectedRoute>} />
        <Route path="/agent/submissions" element={<ProtectedRoute allowedRoles={['AGENT']}><AgentSubmissionsPage /></ProtectedRoute>} />

        {/* Admin Dashboard Routes */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminProductsPage /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminOrdersPage /></ProtectedRoute>} />
        <Route path="/admin/orders/:id" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminOrderReviewPage /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/messages" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMessagesPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
