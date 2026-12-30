import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'nh_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [deliveryFee, setDeliveryFee] = useState(2000);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1, unitOverride = null, notes = '') => {
    const unit = unitOverride || product.unit || 'kg';
    const qty = Math.max(0.25, Number(quantity) || 1);
    const key = product.id ? `p-${product.id}-${unit}` : `c-${product.name}-${unit}`;

    setItems((prev) => {
      const idx = prev.findIndex((it) => it.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.round((next[idx].quantity + qty) * 100) / 100,
          notes: notes || next[idx].notes,
        };
        return next;
      }
      return [
        ...prev,
        {
          key,
          product_id: product.id || null,
          product_name: product.name || product.product_name,
          category_name: product.category_name || 'Fresh Produce',
          image_url: product.image_url || '/images/cat-vegetables.jpg',
          estimated_unit_price: Number(product.estimated_price) || 0,
          unit,
          quantity: qty,
          notes,
        },
      ];
    });
  };

  const updateQuantity = (key, quantity) => {
    const qty = Math.round(Number(quantity) * 100) / 100;
    if (qty <= 0) {
      removeItem(key);
      return;
    }
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, quantity: qty } : it)));
  };

  const updateUnit = (key, unit) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, unit } : it)));
  };

  const updateNotes = (key, notes) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, notes } : it)));
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((it) => it.key !== key));
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.estimated_unit_price) * Number(it.quantity), 0),
    [items]
  );

  const totalCount = useMemo(() => items.length, [items]);
  const estimatedTotal = items.length > 0 ? subtotal + deliveryFee : 0;

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        deliveryFee,
        setDeliveryFee,
        estimatedTotal,
        addItem,
        updateQuantity,
        updateUnit,
        updateNotes,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
