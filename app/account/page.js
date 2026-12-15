'use client';

import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getClientAuth } from '../firebase';
import { readCachedPhoto, writeCachedPhoto } from '../account-avatar';
import { PersonIcon } from '../icons';

const themeKey = 'akos-theme';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(themeKey, theme); } catch { /* private mode */ }
}

function ThemePicker() {
  const [theme, setTheme] = useState('dark');
  useEffect(() => { setTheme(document.documentElement.dataset.theme || 'dark'); }, []);
  return (
    <fieldset>
      <legend>Appearance</legend>
      <div className="chip-row" role="group" aria-label="Colour theme">
        {['dark', 'light'].map((name) => (
          <button key={name} type="button" className={`chip${theme === name ? ' active' : ''}`} aria-pressed={theme === name}
            onClick={() => { setTheme(name); applyTheme(name); }}>
            {name === 'dark' ? 'Dark mode' : 'Light mode'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PhotoPicker({ user }) {
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { setPhoto(readCachedPhoto(user.uid)); }, [user.uid]);

  async function save(dataUrl) {
    setBusy(true);
    setMessage('');
    try {
      const token = await user.getIdToken();
      const result = await fetch('/api/account/', {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo: dataUrl }),
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || 'Unable to save your photo.');
      setPhoto(dataUrl);
      writeCachedPhoto(user.uid, dataUrl);
      setMessage(dataUrl ? 'Profile photo saved.' : 'Profile photo removed.');
    } catch (failure) { setMessage(failure.message); }
    finally { setBusy(false); }
  }

  function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMessage('Choose an image file.'); return; }
    const img = new Image();
    img.onload = () => {
      const size = 96;
      const scale = Math.max(size / img.width, size / img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, (size - img.width * scale) / 2, (size - img.height * scale) / 2, img.width * scale, img.height * scale);
      URL.revokeObjectURL(img.src);
      save(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(img.src); setMessage('That file could not be read as an image.'); };
    img.src = URL.createObjectURL(file);
  }

  return (
    <fieldset>
      <legend>Profile photo</legend>
      <p className="avatar-preview"><span className="account-avatar">{photo ? <img src={photo} alt="Your profile photo" /> : <PersonIcon />}</span></p>
      <p>
        <label className="checkout-link">
          {busy ? 'Saving…' : photo ? 'Change photo' : 'Choose a photo'}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={choose} />
        </label>
        {photo && <> <button type="button" disabled={busy} onClick={() => save(null)}>Remove photo</button></>}
      </p>
      {message && <p role="status">{message}</p>}
      <p className="ticket-small">Your photo is resized to a small square and saved with your account.</p>
    </fieldset>
  );
}

const authErrors = {
  'auth/invalid-credential': 'Unable to sign in. Check your email and password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'Choose a stronger password with at least 6 characters.',
  'auth/password-does-not-meet-requirements': 'Your password does not meet the account password requirements.',
  'auth/email-already-in-use': 'Unable to create this account. Try signing in instead.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Connection failed. Check your internet connection and try again.',
  'auth/popup-closed-by-user': 'Google sign-in was cancelled. You can try again.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled. You can try again.',
  'auth/popup-blocked': 'Allow pop-ups for this site, then try Google sign-in again.',
  'auth/unauthorized-domain': 'Sign-in is not configured for this website address yet.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled yet.',
  'auth/account-exists-with-different-credential': 'Use your existing sign-in method for this account.',
};

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      return onAuthStateChanged(getClientAuth(), (account) => {
        setUser(account);
        setLoading(false);
      }, () => {
        setError('Unable to load your account. Please reload and try again.');
      });
    } catch {
      setError('Unable to initialise sign-in. Please reload and try again.');
    }
  }, []);

  async function runAuth(action) {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      setError(authErrors[failure.code] || 'Unable to complete sign-in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function submitEmail(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = fields.get('email').trim();
    const password = fields.get('password');
    const firstName = fields.get('firstName')?.trim();
    const lastName = fields.get('lastName')?.trim();
    form.reset();
    runAuth(async () => {
      if (!register) {
        await signInWithEmailAndPassword(getClientAuth(), email, password);
        return;
      }
      const { user: account } = await createUserWithEmailAndPassword(getClientAuth(), email, password);
      try {
        await updateProfile(account, { displayName: `${firstName} ${lastName}` });
        const token = await account.getIdToken(true);
        await fetch('/api/account/', {
          method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ firstName, lastName }),
        });
      } catch { /* name directory is best-effort; the account still works */ }
    });
  }

  return (
    <>
      <h1>Account</h1>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <>
          {!error && <p role="status">Checking your sign-in status…</p>}
          {error && <button type="button" onClick={() => window.location.reload()}>Reload sign-in</button>}
        </>
      ) : user ? (
        <>
          <p>Signed in as <strong>{user.email || user.displayName || 'customer'}</strong>.</p>
          <ThemePicker />
          <PhotoPicker user={user} />
          <button type="button" disabled={busy} onClick={() => runAuth(() => signOut(getClientAuth()))}>
            {busy ? 'Please wait…' : 'Sign out'}
          </button>
          <p>Your collection tickets and payment statuses are available on the Orders page.</p>
          <details><summary>Account setup information</summary><p>Your Firebase user ID: <code>{user.uid}</code></p><p>The shop owner can use their own ID for the server-only ADMIN_FIREBASE_UID setting. This ID is not a password.</p></details>
        </>
      ) : (
        <>
          <h2>{register ? 'Create an account' : 'Sign in'}</h2>
          <form onSubmit={submitEmail}>
            <fieldset disabled={busy}>
              <legend>Email and password</legend>
              {register && (
                <>
                  <p><label htmlFor="firstName">First name</label>{' '}
                    <input id="firstName" name="firstName" autoComplete="given-name" required maxLength={40} />
                  </p>
                  <p><label htmlFor="lastName">Last name</label>{' '}
                    <input id="lastName" name="lastName" autoComplete="family-name" required maxLength={40} />
                  </p>
                </>
              )}
              <p><label htmlFor="email">Email</label>{' '}
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
              </p>
              <p><label htmlFor="password">Password</label>{' '}
                <input id="password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 6 : undefined} required />
              </p>
              {register && <p>Use at least 6 characters, or more if required by the password policy.</p>}
              <button type="submit">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
            </fieldset>
          </form>
          <p>
            <button type="button" disabled={busy} onClick={() => runAuth(() => signInWithPopup(getClientAuth(), new GoogleAuthProvider()))}>
              Continue with Google
            </button>
          </p>
          <button type="button" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>
            {register ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
          <p>Sign-in is handled by Google Firebase Authentication. AKOS does not store your password in its own database.</p>
        </>
      )}
    </>
  );
}
