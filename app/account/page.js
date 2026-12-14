'use client';

import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { getClientAuth } from '../firebase';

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
    form.reset();
    runAuth(() => {
      const authenticate = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      return authenticate(getClientAuth(), email, password);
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
