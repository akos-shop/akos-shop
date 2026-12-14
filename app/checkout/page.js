'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../cart-provider';
import { money, products } from '../products-data.mjs';
import { orderRequest, useAccount } from '../use-account';
import BankTransferGuide from '../bank-transfer-guide';

export default function CheckoutPage() {
  const { items, count, pence, ready, setQuantity } = useCart();
  const { user, loading, error: authError } = useAccount();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const attempt = useRef(null);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/checkout/', { cache: 'no-store' }).then((res) => {
      if (!res.ok) throw new Error();
      return res.json();
    }).then(setConfig).catch(() => setError('Unable to check checkout availability. Please reload.'));
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy || !user || !config?.enabled) return;
    const form = new FormData(event.currentTarget);
    const details = { name: form.get('name').trim(), paymentMethod: form.get('payment'), items };
    const fingerprint = JSON.stringify({ uid: user.uid, ...details });
    if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, requestId: crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      const result = await orderRequest(user, 'POST', { ...details, requestId: attempt.current.requestId });
      for (const id of Object.keys(items)) setQuantity(id, 0);
      router.push(`/orders/#${result.id}`);
    } catch (failure) {
      setError(failure.message || 'Unable to place the order. Check Orders before retrying.');
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Checkout</h1>
      {(error || authError) && <p role="alert">{error || authError}</p>}
      {loading || !ready ? <p>Loading checkout…</p> : !user ? <p><Link href="/account/">Sign in</Link> before placing an order. Your cart will stay saved.</p> : !count ? <p>Your cart is empty. <Link href="/products/">Browse products</Link></p> : (
        <>
          <ul>{products.filter((product) => items[product.id]).map((product) => <li key={product.id}>{items[product.id]} × {product.name} — {money(product.price * items[product.id])}</li>)}</ul>
          <p className="cart-total">Total: <strong>{money(pence)}</strong></p>
          <p>Maximum 20 of each product and 40 items per order. Larger requests can be arranged directly.</p>
          {!config ? <p>Checking availability…</p> : !config.enabled ? <p role="status">Ordering is temporarily unavailable while the shop connection is being checked. Your cart is saved. No payment or order will be taken; please try again later.</p> : null}
          <form onSubmit={submit}>
            <fieldset disabled={busy || !config?.enabled}>
              <legend>Collection ticket</legend>
              <p><label htmlFor="customer-name">Your name</label> <input id="customer-name" name="name" autoComplete="name" defaultValue={user.displayName || ''} required maxLength={80} /></p>
              <p>Ticket email: {user.email}. Your ticket stays in your account; confirmation is not emailed to you automatically.</p>
              <p><label className="payment-option"><input type="radio" name="payment" value="cash" defaultChecked required /> Reserve now, pay cash on collection</label></p>
              <p><label className="payment-option"><input type="radio" name="payment" value="bank" disabled={!config?.bankEnabled} /> Bank transfer{!config?.bankEnabled ? ' — not enabled yet' : ''}</label></p>
              <BankTransferGuide />
              <p>Collection only. There is no guaranteed next-day collection. We will contact you by email to arrange the next available day, subject to stock confirmation.</p>
              <p>Transfers remain unpaid until checked against the bank account. Do not send money until your saved ticket displays payment instructions.</p>
              <p>We store your name, account email, items and order statuses to handle your order, and email the ticket to the shop owner. Do not enter addresses or other sensitive details.</p>
              <p><label className="payment-option"><input type="checkbox" required /> I have checked the items and collection conditions.</label></p>
              <button type="submit">{busy ? 'Creating ticket…' : 'Place order & get ticket'}</button>
            </fieldset>
          </form>
          <p><Link href="/cart/">Back to cart</Link></p>
        </>
      )}
    </>
  );
}
