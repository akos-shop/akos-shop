'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { cartTotals, normaliseCart, products } from './products-data.mjs';

const CartContext = createContext(null);
const storageKey = 'akos-cart-v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState({});
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    try {
      setItems(normaliseCart(JSON.parse(localStorage.getItem(storageKey) || '{}')));
    } catch {
      setNotice('Your saved cart could not be loaded. You can start a new cart.');
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      setNotice('Your browser cannot save this cart. It will only last for this visit.');
    }
  }, [items, ready]);

  function setQuantity(id, quantity) {
    if (!ready || !products.some((product) => product.id === id)) return;
    setItems((current) => normaliseCart({ ...current, [id]: quantity }));
  }

  function addItem(id) {
    if (!ready || !products.some((product) => product.id === id)) return;
    setItems((current) => normaliseCart({ ...current, [id]: (current[id] || 0) + 1 }));
  }

  return (
    <CartContext.Provider value={{ items, ready, notice, addItem, setQuantity, ...cartTotals(items) }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

export function CartLink() {
  const { count } = useCart();
  return <Link className="nav-pill" href="/cart/">Cart <span className="cart-count">{count}</span></Link>;
}
