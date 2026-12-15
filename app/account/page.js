'use client';

import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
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

async function accountRequest(user, method, body) {
  const token = await user.getIdToken();
  const result = await fetch('/api/account/', {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store',
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'Unable to save. Please try again.');
  return data;
}

function hasPasswordLogin(user) {
  return user.providerData?.some((provider) => provider.providerId === 'password');
}

async function reauthenticate(user, password) {
  if (hasPasswordLogin(user)) {
    if (!password) throw Object.assign(new Error('Enter your current password first.'), { code: 'auth/missing-password' });
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }
}

function NameEditor({ user }) {
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    accountRequest(user, 'GET').then(setProfile).catch(() => {
      const [first = '', ...rest] = (user.displayName || '').split(' ');
      setProfile({ firstName: first, lastName: rest.join(' ') });
    });
  }, [user]);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const firstName = form.get('firstName').trim();
    const lastName = form.get('lastName').trim();
    setBusy(true);
    setMessage('');
    try {
      await updateProfile(user, { displayName: `${firstName} ${lastName}` });
      await accountRequest(user, 'PATCH', { firstName, lastName });
      setMessage('Name saved.');
    } catch (failure) { setMessage(failure.message); }
    finally { setBusy(false); }
  }

  return (
    <fieldset>
      <legend>Your name</legend>
      {!profile ? <p>Loading…</p> : (
        <form onSubmit={save}>
          <p><label htmlFor="edit-first">First name</label>{' '}
            <input id="edit-first" name="firstName" autoComplete="given-name" required maxLength={40} defaultValue={profile.firstName || ''} /></p>
          <p><label htmlFor="edit-last">Last name</label>{' '}
            <input id="edit-last" name="lastName" autoComplete="family-name" required maxLength={40} defaultValue={profile.lastName || ''} /></p>
          <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save name'}</button>
          {message && <p role="status">{message}</p>}
        </form>
      )}
    </fieldset>
  );
}

function PasswordEditor({ user }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [needsReset, setNeedsReset] = useState(false);

  async function save(event) {
    event.preventDefault();
    const next = new FormData(event.currentTarget).get('newPassword');
    event.currentTarget.reset();
    setBusy(true);
    setMessage('');
    try {
      await updatePassword(user, next);
      setMessage('Password changed.');
    } catch (failure) {
      if (failure.code === 'auth/requires-recent-login') {
        setNeedsReset(true);
        setMessage('For security, this needs a fresh sign-in. You can get a reset link emailed to you instead.');
      } else {
        setMessage(authErrors[failure.code] || failure.message || 'Unable to change your password.');
      }
    } finally { setBusy(false); }
  }

  async function emailReset() {
    setBusy(true);
    setMessage('');
    try {
      await sendPasswordResetEmail(getClientAuth(), user.email);
      setMessage('Reset link sent — check your email inbox and spam.');
    } catch (failure) { setMessage(authErrors[failure.code] || 'Unable to send the reset email.'); }
    finally { setBusy(false); }
  }

  return (
    <fieldset>
      <legend>Change password</legend>
      <form onSubmit={save}>
        <p><label htmlFor="new-pw">New password</label>{' '}
          <input id="new-pw" name="newPassword" type="password" autoComplete="new-password" minLength={6} required /></p>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        {needsReset && <> <button type="button" disabled={busy} onClick={emailReset}>Email me a reset link</button></>}
        {message && <p role="status">{message}</p>}
      </form>
    </fieldset>
  );
}

function DeleteAccount({ user }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function remove(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('currentPassword');
    setBusy(true);
    setMessage('');
    try {
      await reauthenticate(user, password);
      try { await accountRequest(user, 'DELETE'); } catch { /* still delete the sign-in even if cleanup fails */ }
      await deleteUser(user);
      setConfirming(false);
    } catch (failure) {
      setMessage(authErrors[failure.code] || failure.message || 'Unable to delete your account.');
      setBusy(false);
    }
  }

  return (
    <fieldset>
      <legend>Delete account</legend>
      {!confirming ? (
        <p><button type="button" className="remove-item" onClick={() => { setConfirming(true); setMessage(''); }}>Delete my account</button></p>
      ) : (
        <form onSubmit={remove}>
          <fieldset disabled={busy}>
            <legend>Are you sure?</legend>
            <p>This permanently deletes your sign-in and account details. Your past tickets stay as sales records. This cannot be undone.</p>
            {hasPasswordLogin(user) ? (
              <p><label htmlFor="delete-pw">Current password</label>{' '}
                <input id="delete-pw" name="currentPassword" type="password" autoComplete="current-password" required /></p>
            ) : <p>You will be asked to confirm with Google.</p>}
            {message && <p role="alert">{message}</p>}
            <button type="submit">{busy ? 'Deleting…' : 'Yes, delete my account'}</button>{' '}
            <button type="button" onClick={() => setConfirming(false)}>Keep my account</button>
          </fieldset>
        </form>
      )}
    </fieldset>
  );
}

const authErrors = {
  'auth/missing-password': 'Enter your current password first.',
  'auth/wrong-password': 'That password is incorrect.',
  'auth/requires-recent-login': 'For security, sign out and sign in again, then retry.',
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
  const [notice, setNotice] = useState('');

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

  async function runAuth(action, success = '') {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await action();
      setNotice(success);
    } catch (failure) {
      setError(authErrors[failure.code] || 'Unable to complete sign-in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function forgotPassword() {
    const email = document.getElementById('email').value.trim();
    if (!email) { setError('Enter your email above first, then use Forgot password.'); return; }
    runAuth(() => sendPasswordResetEmail(getClientAuth(), email), 'Password reset link sent — check your inbox and spam.');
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
      {notice && <p role="status">{notice}</p>}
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
          <NameEditor user={user} />
          {hasPasswordLogin(user) && <PasswordEditor user={user} />}
          <DeleteAccount user={user} />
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
              {!register && <> <button type="button" disabled={busy} onClick={forgotPassword}>Forgot password?</button></>}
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
