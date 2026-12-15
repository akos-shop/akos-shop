'use client';

import { useEffect, useState } from 'react';
import { useAccount } from './use-account';
import { PersonIcon } from './icons';

const cacheKey = (uid) => `akos-pfp:${uid}`;

export function readCachedPhoto(uid) {
  try { return uid ? localStorage.getItem(cacheKey(uid)) : null; } catch { return null; }
}

export function writeCachedPhoto(uid, photo) {
  try {
    if (photo) localStorage.setItem(cacheKey(uid), photo);
    else localStorage.removeItem(cacheKey(uid));
    window.dispatchEvent(new Event('akos-avatar-changed'));
  } catch { /* cache is best-effort */ }
}

export default function AccountAvatar() {
  const { user } = useAccount();
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    if (!user) { setPhoto(null); return; }
    const cached = readCachedPhoto(user.uid);
    if (cached) setPhoto(cached);
    let cancelled = false;
    user.getIdToken()
      .then((token) => fetch('/api/account/', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPhoto(data.photo || null);
        writeCachedPhoto(user.uid, data.photo || null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    const refresh = () => setPhoto(readCachedPhoto(user?.uid));
    window.addEventListener('akos-avatar-changed', refresh);
    return () => window.removeEventListener('akos-avatar-changed', refresh);
  }, [user]);

  return (
    <span className="account-avatar" aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : <PersonIcon />}
    </span>
  );
}
