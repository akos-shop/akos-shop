'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cartTotals, normaliseCart, products as fallbackProducts } from './products-data.mjs';
import { CartIcon } from './icons';

const CartContext = createContext(null);
const storageKey = 'akos-cart-v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState({});
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [toast, setToast] = useState(null);
  const [products, setProducts] = useState(fallbackProducts);
  const [productsReady, setProductsReady] = useState(false);

  useEffect(() => {
    try {
      setItems(normaliseCart(JSON.parse(localStorage.getItem(storageKey) || '{}')));
    } catch {
      setNotice('Your saved cart could not be loaded. You can start a new cart.');
    }
    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => fetch('/api/products/', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.products?.length) return;
        setProducts(data.products);
        setItems((current) => normaliseCart(current, data.products));
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setProductsReady(true); });
    refresh();
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
    };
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
    setItems((current) => normaliseCart({ ...current, [id]: quantity }, products));
  }

  function addItem(id) {
    const product = products.find((entry) => entry.id === id);
    if (!ready || !product || product.stock === 0) return;
    setItems((current) => normaliseCart({ ...current, [id]: (current[id] || 0) + 1 }, products));
  }

  function notify(text) {
    setToast({ text, at: Date.now() });
  }

  return (
    <CartContext.Provider value={{ items, ready, productsReady, notice, products, addItem, setQuantity, notify, toast, ...cartTotals(items, products) }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

export function CartLink() {
  const { count } = useCart();
  const pathname = usePathname();
  const active = pathname.startsWith('/cart/');
  return (
    <Link className={`nav-pill${active ? ' active' : ''}`} href="/cart/" aria-current={active ? 'page' : undefined}>
      <CartIcon /> <span>Cart <span className="cart-count" key={count}>{count}</span></span>
    </Link>
  );
}

export function CartToast() {
  const { toast } = useCart();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) return undefined;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return <p className={`cart-toast${visible ? ' show' : ''}`} role="status">{toast.text}</p>;
}
