'use client';

import { useEffect, useState } from 'react';
import { useAccount, productRequest } from './use-account';
import { AdminIcon } from './icons';
import NavLink from './nav-link';

const cacheKey = (uid) => `akos-admin:${uid}`;

export default function AdminLink() {
  const { user, loading } = useAccount();
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (loading) return undefined;
    if (!user) { setAdmin(false); return undefined; }
    try { setAdmin(localStorage.getItem(cacheKey(user.uid)) === '1'); } catch { /* keep false */ }
    let cancelled = false;
    productRequest(user)
      .then((data) => {
        if (cancelled) return;
        setAdmin(!!data.admin);
        try { localStorage.setItem(cacheKey(user.uid), data.admin ? '1' : '0'); } catch { /* private mode */ }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, loading]);

  if (!admin) return null;
  return (
    <NavLink className="admin-pill" href="/admin/" aria-label="Manage products">
      <AdminIcon /> <span>Admin</span>
    </NavLink>
  );
}
