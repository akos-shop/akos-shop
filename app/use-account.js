'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getClientAuth } from './firebase';

export function useAccount() {
  const [account, setAccount] = useState({ user: null, loading: true, error: '' });
  useEffect(() => {
    try {
      return onAuthStateChanged(getClientAuth(), (user) => setAccount({ user, loading: false, error: '' }), () => setAccount({ user: null, loading: false, error: 'Unable to check sign-in. Please reload.' }));
    } catch {
      setAccount({ user: null, loading: false, error: 'Unable to check sign-in. Please reload.' });
    }
  }, []);
  return account;
}

export async function orderRequest(user, method = 'GET', body, all = false) {
  const token = await user.getIdToken();
  const result = await fetch(`/api/orders/${all ? '?all=true' : ''}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store',
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'The order service is unavailable.');
  return data;
}

export async function productRequest(user, method = 'GET', body) {
  const token = await user.getIdToken();
  const result = await fetch('/api/products/', {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store',
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'The product service is unavailable.');
  return data;
}

export async function discountRequest(user, method = 'GET', body, all = false) {
  const token = await user.getIdToken();
  const result = await fetch(`/api/discounts/${all ? '?all=true' : ''}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store',
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'The offer service is unavailable.');
  return data;
}
