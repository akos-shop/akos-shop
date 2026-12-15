'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../cart-provider';
import { money } from '../products-data.mjs';
import { discountRequest, orderRequest, useAccount } from '../use-account';
import BankTransferGuide from '../bank-transfer-guide';
import { bankOptions, bankTransferStatus, refundPolicy, refundPolicyVersion } from '../checkout-rules.mjs';

export default function CheckoutPage() {
  const { items, count, pence, ready, products, setQuantity } = useCart();
  const { user, loading, error: authError } = useAccount();
  const [config, setConfig] = useState(null);
  const [offers, setOffers] = useState([]);
  const [offerId, setOfferId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [requestedPayment, setRequestedPayment] = useState('cash');
  const [provider, setProvider] = useState('');
  const [canSend, setCanSend] = useState(null);
  const [monzoEnabled, setMonzoEnabled] = useState(null);
  const [cashFallbackAccepted, setCashFallbackAccepted] = useState(false);
  const attempt = useRef(null);
  const router = useRouter();
  const bankDeclaration = { provider, canSend, monzoEnabled };
  const bankState = bankTransferStatus(bankDeclaration);
  const paymentMethod = requestedPayment === 'bank' && bankState === 'eligible' ? 'bank' : 'cash';
  const unsupported = ['rooster', 'no-transfers'].includes(provider);
  const selectedOffer = offers.find((offer) => offer.id === offerId) || null;
  const freeOnly = !count && selectedOffer?.type === 'coupon';
  const canCheckout = count > 0 || freeOnly;

  useEffect(() => {
    fetch('/api/checkout/', { cache: 'no-store' }).then((res) => {
      if (!res.ok) throw new Error();
      return res.json();
    }).then(setConfig).catch(() => setError('Unable to check checkout availability. Please reload.'));
  }, []);

  useEffect(() => {
    if (!user) return;
    discountRequest(user).then((data) => setOffers(data.offers || [])).catch(() => setOffers([]));
  }, [user]);

  function chooseProvider(value) {
    setProvider(value);
    setCanSend(null);
    setMonzoEnabled(null);
    setCashFallbackAccepted(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !user || !config?.enabled) return;
    const form = new FormData(event.currentTarget);
    const details = {
      name: form.get('name').trim(), items, requestedPayment, paymentMethod, offerId: offerId || null,
      bankDeclaration: requestedPayment === 'bank' ? bankDeclaration : null,
      refundPolicyAccepted: form.get('refundPolicy') === 'on' ? refundPolicyVersion : null,
      collectionAccepted: form.get('collectionAccepted') === 'on', cashFallbackAccepted,
    };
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
      {loading || !ready ? <p>Loading checkout…</p> : !user ? <p><Link href="/account/">Sign in</Link> before placing an order. Your cart will stay saved.</p> : !count && !offers.length ? <p>Your cart is empty. <Link href="/products/">Browse products</Link></p> : (
        <>
          {count > 0 ? (
            <>
              <ul>{products.filter((product) => items[product.id]).map((product) => <li key={product.id}>{items[product.id]} × {product.name} — {money(product.price * items[product.id])}</li>)}</ul>
              <p className="cart-total">Total: <strong>{money(pence)}</strong></p>
            </>
          ) : <p>Your cart is empty — you can still redeem a free-item coupon on its own.</p>}
          {offers.length > 0 && (
            <fieldset className="checkout-box offer-box">
              <legend>Offers on your account</legend>
              <p><label className="payment-option"><input type="radio" name="offer" value="" checked={offerId === ''} onChange={() => setOfferId('')} /> Don&apos;t use an offer now</label></p>
              {offers.map((offer) => (
                <p key={offer.id}><label className="payment-option"><input type="radio" name="offer" value={offer.id} checked={offerId === offer.id} onChange={() => setOfferId(offer.id)} /> {offer.description}</label></p>
              ))}
              {selectedOffer?.type === 'coupon' && count > 0 && <p className="ticket-small">The free item will be added to this order.</p>}
              {selectedOffer?.type === 'coupon' && !count && <p className="ticket-small">This will create a ticket for just your free item.</p>}
              {selectedOffer?.type === 'discount' && !count && <p className="ticket-small">Discounts need items in your cart — add something first.</p>}
            </fieldset>
          )}
          <p>Maximum 20 of each product and 40 items per order. Larger requests can be arranged directly.</p>
          {!config ? <p>Checking availability…</p> : !config.enabled ? <p role="status">Ordering is temporarily unavailable while the shop connection is being checked. Your cart is saved. No payment or order will be taken; please try again later.</p> : null}
          <form onSubmit={submit}>
            <fieldset disabled={busy || !config?.enabled}>
              <legend>Collection ticket</legend>
              <p><label htmlFor="customer-name">Your name</label> <input id="customer-name" name="name" autoComplete="name" defaultValue={user.displayName || ''} required maxLength={80} /></p>
              <p>Ticket email: {user.email}. Your ticket stays in your account; confirmation is not emailed to you automatically.</p>
              <p><label className="payment-option"><input type="radio" name="payment" value="cash" checked={requestedPayment === 'cash'} onChange={() => setRequestedPayment('cash')} /> Reserve now, pay cash on collection</label></p>
              <p><label className="payment-option"><input type="radio" name="payment" value="bank" checked={requestedPayment === 'bank'} onChange={() => setRequestedPayment('bank')} disabled={!config?.bankEnabled} /> Bank transfer{!config?.bankEnabled ? ' — not enabled yet' : ''}</label></p>

              <fieldset className="checkout-box refund-box">
                <legend>1. Read the refund information</legend>
                {refundPolicy.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                <label className="payment-option"><input type="checkbox" name="refundPolicy" required /> I have read and understand the refund information.</label>
              </fieldset>

              {requestedPayment === 'bank' && <fieldset className="checkout-box bank-check-box">
                <legend>2. Check your bank/account</legend>
                <p>Tick one account below. This is a self-check based on your answers, not a bank-account check. We never ask for bank logins or card details.</p>
                <div className="bank-options">
                  {bankOptions.map(([id, label]) => <label className="payment-option" key={id}><input type="radio" name="bankProvider" value={id} checked={provider === id} onChange={() => chooseProvider(id)} required /> {label}</label>)}
                </div>
                {provider && !unsupported && <p><label className="payment-option"><input type="checkbox" checked={canSend === true} onChange={(event) => { setCanSend(event.target.checked); setCashFallbackAccepted(false); }} /> My account lets me send a UK bank transfer to a new person using their name, sort code and account number, and my sending limit covers this order.</label></p>}
                {provider === 'monzo-under16' && <p><label className="payment-option"><input type="checkbox" checked={monzoEnabled === true} onChange={(event) => { setMonzoEnabled(event.target.checked); setCashFallbackAccepted(false); }} /> I am 13 or older, my parent/guardian has enabled payment transfers, and I have completed Monzo’s identity checks.</label></p>}
                <div role="status">
                  {bankState === 'unanswered' ? <p>Choose your bank/account to continue.</p> : bankState === 'eligible' ? <p><strong>Your answers support bank transfer.</strong> Your bank can still apply its own limits or checks.</p> : <p><strong>Cash on collection only for this order.</strong> {unsupported ? 'This selection does not support direct outgoing transfers from the child/card account.' : 'The transfer checks are not confirmed. Tick them only if they are true, or continue with cash.'}</p>}
                </div>
                {provider && bankState !== 'eligible' && <label className="payment-option"><input type="checkbox" checked={cashFallbackAccepted} onChange={(event) => setCashFallbackAccepted(event.target.checked)} required /> I understand this order will be cash on collection, not bank transfer.</label>}
                <BankTransferGuide />
              </fieldset>}

              <p>Collection only. There is no guaranteed next-day collection. We will contact you by email to arrange the next available day, subject to stock confirmation.</p>
              <p>Transfers remain unpaid until checked against the bank account. Do not send money until your saved ticket displays payment instructions.</p>
              <p>We store your name, account email, items and order statuses to handle your order, and email the ticket to the shop owner. We record that you read the refund information and, if used, your bank self-check answers. Do not enter addresses or other sensitive details.</p>
              <p><label className="payment-option"><input type="checkbox" name="collectionAccepted" required /> I have checked the items and collection conditions.</label></p>
              <p role="status"><strong>Payment for this order: {paymentMethod === 'bank' ? 'Bank transfer' : 'Cash on collection'}</strong></p>
              <button type="submit" disabled={!canCheckout}>{busy ? 'Creating ticket…' : !count ? 'Claim free item' : paymentMethod === 'bank' ? 'Place bank-transfer order' : 'Reserve — pay cash on collection'}</button>
            </fieldset>
          </form>
          <p><Link href="/cart/">Back to cart</Link></p>
        </>
      )}
    </>
  );
}
