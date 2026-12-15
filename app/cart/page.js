'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useCart } from '../cart-provider';
import { money } from '../products-data.mjs';
import { discountRequest, orderRequest, useAccount } from '../use-account';
import { refundPolicyVersion } from '../checkout-rules.mjs';

function RedeemConfirm({ offer, user, onDone, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  async function redeem(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const name = user.displayName || user.email;
      const result = await orderRequest(user, 'POST', {
        name, items: {}, requestedPayment: 'cash', paymentMethod: 'cash', bankDeclaration: null,
        refundPolicyAccepted: form.get('refundPolicy') === 'on' ? refundPolicyVersion : null,
        collectionAccepted: form.get('collectionAccepted') === 'on', cashFallbackAccepted: false,
        offerId: offer.id, requestId: crypto.randomUUID(),
      });
      router.push(`/orders/#${result.id}`);
    } catch (failure) {
      setError(failure.message || 'Unable to redeem this offer.');
      setBusy(false);
      onDone();
    }
  }

  return (
    <form onSubmit={redeem}>
      <fieldset disabled={busy}>
        <legend>Redeem “{offer.description}”?</legend>
        <p>This creates its own collection ticket. {offer.type === 'coupon' ? 'There is nothing to pay.' : 'You pay the discounted price on collection.'}</p>
        <p><label className="payment-option"><input type="checkbox" name="refundPolicy" required /> I have read the refund information.</label></p>
        <p><label className="payment-option"><input type="checkbox" name="collectionAccepted" required /> I understand the collection conditions.</label></p>
        {error && <p role="alert">{error}</p>}
        <button type="submit">{busy ? 'Redeeming…' : 'Redeem now'}</button>{' '}
        <button type="button" onClick={onCancel}>Not now</button>
      </fieldset>
    </form>
  );
}

function VouchersTab({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [redeeming, setRedeeming] = useState(null);

  const load = useCallback(async () => {
    try { setData(await discountRequest(user)); setError(''); }
    catch (failure) { setError(failure.message); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Loading your offers…</p>;
  return (
    <>
      <p>Rank: <strong className={`rank-badge rank-${data.rank?.toLowerCase().replace(/\s+/g, '-')}`}>{data.rank}</strong> · {data.orderCount} {data.orderCount === 1 ? 'order' : 'orders'}</p>
      {!data.offers?.length ? <p>No vouchers or discounts on your account yet. The shop owner can assign them from Admin.</p> : (
        <ul className="cart-items">
          {data.offers.map((offer) => (
            <li className="cart-item" key={offer.id}>
              <div className="cart-item-details">
                <h2>{offer.description}</h2>
                <p className="ticket-small">Valid until {new Date(offer.expiresAt).toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric' })}</p>
                {redeeming === offer.id ? (
                  <RedeemConfirm offer={offer} user={user} onDone={load} onCancel={() => setRedeeming(null)} />
                ) : offer.type === 'coupon' ? (
                  <button type="button" onClick={() => setRedeeming(offer.id)}>Redeem — free item ticket</button>
                ) : offer.scope === 'item' ? (
                  <button type="button" onClick={() => setRedeeming(offer.id)}>Redeem — discounted item ticket</button>
                ) : (
                  <p className="ticket-small">Choose this offer at checkout — it applies to a basket.</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CartItems() {
  const { items, ready, notice, count, pence, products, setQuantity } = useCart();
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {!ready ? <p role="status">Loading your cart…</p> : count === 0 ? (
        <p>Your cart is empty. <Link href="/products/">Browse products</Link></p>
      ) : (
        <>
          <ul className="cart-items">
            {products.filter((product) => items[product.id]).map((product) => (
              <li className="cart-item" key={product.id}>
                {product.image ? <Image src={product.image} alt={product.name} width={70} height={85} /> : <span className="cart-thumb" aria-hidden="true">{product.name.slice(0, 1)}</span>}
                <div className="cart-item-details">
                  <h2>{product.name}</h2>
                  <p>{money(product.price)} /{product.unit}</p>
                  <div className="quantity-controls">
                    <button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => setQuantity(product.id, items[product.id] - 1)}>−</button>
                    <span aria-label={`${product.name} quantity`}>{items[product.id]}</span>
                    <button type="button" disabled={items[product.id] >= 99} aria-label={`Increase ${product.name} quantity`} onClick={() => setQuantity(product.id, items[product.id] + 1)}>+</button>
                    <button className="remove-item" type="button" aria-label={`Remove ${product.name} from cart`} onClick={() => setQuantity(product.id, 0)}>Remove</button>
                  </div>
                </div>
                <strong className="line-total">{money(product.price * items[product.id])}</strong>
              </li>
            ))}
          </ul>
          <p className="cart-total" role="status">{count} {count === 1 ? 'item' : 'items'} · Total: <strong>{money(pence)}</strong></p>
          <p>Saved on this browser only. Items are not reserved and no order has been placed.</p>
          <Link className="checkout-link" href="/checkout/">Continue to checkout</Link>
          <p><Link href="/products/">Continue shopping</Link></p>
        </>
      )}
    </>
  );
}

export default function CartPage() {
  const { user, loading } = useAccount();
  const [tab, setTab] = useState('cart');

  return (
    <>
      <h1>Your Cart</h1>
      <div className="chip-row" role="tablist" aria-label="Cart sections">
        <button type="button" role="tab" aria-selected={tab === 'cart'} className={`chip${tab === 'cart' ? ' active' : ''}`} onClick={() => setTab('cart')}>Cart</button>
        <button type="button" role="tab" aria-selected={tab === 'vouchers'} className={`chip${tab === 'vouchers' ? ' active' : ''}`} onClick={() => setTab('vouchers')}>Vouchers &amp; Discounts</button>
      </div>
      {tab === 'vouchers' ? (
        loading ? <p>Checking sign-in…</p> : !user ? <p><Link href="/account/">Sign in</Link> to view your vouchers and discounts.</p> : <VouchersTab user={user} />
      ) : <CartItems />}
    </>
  );
}
