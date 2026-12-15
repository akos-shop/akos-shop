'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money } from '../products-data.mjs';
import { orderRequest, useAccount } from '../use-account';
import BankTransferGuide from '../bank-transfer-guide';

const placedFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

function formatPlaced(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'time unknown';
  return placedFormat.format(date).replace(',', ' at').replace(/\s?(am|pm)$/i, (match) => match.trim().toLowerCase());
}

function CancelOrder({ order, user, onSaved }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (['Collected', 'Cancelled', 'Cancellation requested'].includes(order.collectionStatus)) return null;

  async function cancel(event) {
    event.preventDefault();
    const sent = new FormData(event.currentTarget).get('transferSent');
    setBusy(true);
    setError('');
    try {
      await orderRequest(user, 'PATCH', { id: order._id, action: 'cancel', ...(sent ? { transferSent: sent === 'yes' } : {}) });
      onSaved();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="cancel-controls">
      {error && <p role="alert">{error}</p>}
      {!confirming ? <button type="button" onClick={() => setConfirming(true)}>Cancel order</button> : (
        <form onSubmit={cancel}>
          <fieldset disabled={busy}>
            <legend>Cancel this order?</legend>
            <p>This does not reverse a transfer or automatically refund money. Paid orders and transfers already sent need the shop owner to review your request.</p>
            {order.paymentMethod === 'bank' && order.paymentStatus !== 'Paid' && <p><label className="payment-option">Have you already sent the bank transfer?{' '}
              <select name="transferSent" required defaultValue=""><option value="" disabled>Choose an answer</option><option value="no">No, I have not sent money</option><option value="yes">Yes, I have sent money</option></select>
            </label></p>}
            <button type="submit">{busy ? 'Saving…' : order.paymentStatus === 'Paid' ? 'Request cancellation' : 'Confirm cancellation'}</button>{' '}
            <button type="button" onClick={() => setConfirming(false)}>Keep order</button>
          </fieldset>
        </form>
      )}
    </div>
  );
}

function AdminControls({ order, user, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function update(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await save({ paymentStatus: form.get('paymentStatus'), collectionStatus: form.get('collectionStatus'), collectionNote: form.get('collectionNote') });
  }

  async function save(update) {
    setBusy(true);
    setError('');
    try {
      await orderRequest(user, 'PATCH', { id: order._id, ...update });
      onSaved();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="admin-controls">
      <h3>Manage ticket</h3>
      {error && <p role="alert">{error}</p>}
      <p>Email notification: {order.notificationStatus === 'sent' ? 'Accepted by email service (delivery not guaranteed)' : order.notificationStatus}</p>
      {order.notificationStatus !== 'sent' && <button disabled={busy} type="button" onClick={() => save({ action: 'retry-email' })}>Retry notification</button>}
      {order.cancellationNotificationStatus && <p>Cancellation email: {order.cancellationNotificationStatus}</p>}
      {order.cancellationNotificationStatus && order.cancellationNotificationStatus !== 'sent' && <button disabled={busy} type="button" onClick={() => save({ action: 'retry-cancellation-email' })}>Retry cancellation notification</button>}
      <form onSubmit={update}>
        <fieldset disabled={busy}>
          <legend>Admin only</legend>
          <p><label>Payment <select name="paymentStatus" defaultValue={order.paymentStatus}>
            <option>{order.paymentMethod === 'cash' ? 'Cash due' : 'Awaiting transfer'}</option><option>Paid</option>
          </select></label></p>
          <p><label>Collection <select name="collectionStatus" defaultValue={order.collectionStatus}>
            {['Not scheduled', 'Ready for collection', 'Collected', 'Cancelled', 'Cancellation requested'].map((status) => <option key={status}>{status}</option>)}
          </select></label></p>
          <p><label>Collection instructions <textarea name="collectionNote" maxLength={300} defaultValue={order.collectionNote} /></label></p>
          <p>Only mark Paid after receiving cash or checking the actual bank transfer. Email the customer yourself when collection is arranged.</p>
          <button type="submit">{busy ? 'Saving…' : 'Save ticket status'}</button>
        </fieldset>
      </form>
    </div>
  );
}

export default function OrdersPage() {
  const { user, loading, error: authError } = useAccount();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [all, setAll] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    if (user) orderRequest(user, 'GET', undefined, all).then((result) => {
      if (active) setData({ ...result, owner: user.uid });
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [user, all, revision]);

  const tickets = data?.owner === user?.uid ? data : null;
  return (
    <>
      <h1>Order Tickets</h1>
      {(error || authError) && <p role="alert">{error || authError}</p>}
      {loading ? <p>Checking sign-in…</p> : !user ? <p><Link href="/account/">Sign in</Link> to view your tickets.</p> : (
        <>
          {tickets && !all && <p>Rank: <strong className={`rank-badge rank-${tickets.rank?.toLowerCase().replace(/\s+/g, '-')}`}>{tickets.rank}</strong> · {tickets.orderCount} {tickets.orderCount === 1 ? 'order' : 'orders'}{tickets.next ? ` — ${tickets.next.ordersNeeded} more to ${tickets.next.name}` : ''}</p>}
          <div className="ticket-toolbar">
            <button type="button" onClick={() => setRevision((value) => value + 1)}>Refresh tickets</button>{' '}
            {tickets?.orders.length > 0 && <button type="button" onClick={() => window.print()}>Print tickets</button>}{' '}
            {tickets?.admin && <button type="button" onClick={() => setAll(!all)}>{all ? 'Show my tickets' : 'Manage all tickets'}</button>}{' '}
            {tickets?.admin && <Link className="checkout-link" href="/admin/">Manage products</Link>}
          </div>
          {!tickets && !error && <p>Loading tickets…</p>}
          {tickets?.orders.length === 0 && <p>No tickets yet. <Link href="/products/">Browse products</Link></p>}
          {tickets?.orders.map((order) => (
            <article className="order-ticket" id={order._id} key={`${order._id}-${revision}`}>
              <h2>{order._id}</h2>
              <p><strong>{order.name}</strong> · {order.email}</p>
              <p>Placed: {formatPlaced(order.createdAt)} (UK time)</p>
              <ul>{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name} — {item.free ? 'FREE' : money(item.price * item.quantity)}</li>)}</ul>
              {order.offer && <p><strong>Offer applied:</strong> {order.offer.description}{order.offer.saving ? ` — saved ${money(order.offer.saving)}` : ''}</p>}
              <p className="ticket-total">Total: <strong>{money(order.total)}</strong></p>
              <p>Payment: <strong>{order.paymentStatus}</strong> ({order.paymentMethod === 'cash' ? 'cash on collection' : 'bank transfer'})</p>
              <p>Collection: <strong>{order.collectionStatus}</strong></p>
              {order.collectionStatus === 'Cancelled' ? <p>This order is cancelled. Do not send payment or collect these items. If money was already sent, contact the shop to arrange a refund; cancellation does not reverse a transfer.</p> : order.collectionStatus === 'Cancellation requested' ? <p>Your cancellation request needs review. Do not send further payment or collect until the shop replies. No automatic refund has been issued.</p> : <p>{order.collectionNote || 'Collection day not arranged yet. We will contact you at your account email with our next available collection day.'}</p>}
              {order.paymentMethod === 'cash' && order.paymentStatus !== 'Paid' && !['Cancelled', 'Cancellation requested'].includes(order.collectionStatus) && <p>Bring {money(order.total)} in cash and show this ticket when collecting.</p>}
              {order.paymentMethod === 'bank' && order.paymentStatus !== 'Paid' && !['Cancelled', 'Cancellation requested', 'Collected'].includes(order.collectionStatus) && (
                tickets.bank ? <section className="bank-instructions">
                  <h3>Bank transfer instructions</h3>
                  <p>Account name: {tickets.bank.name}<br />Sort code: {tickets.bank.sortCode}<br />Account number: {tickets.bank.accountNumber}</p>
                  <p>Amount: {money(order.total)}<br />Reference: <strong>{order._id}</strong></p>
                  <p>Your ticket will only be marked paid after the transfer has been checked. A screenshot is not payment confirmation.</p>
                  <BankTransferGuide />
                </section> : <p>Bank instructions are unavailable. Do not transfer money until the shop confirms the details.</p>
              )}
              <p className="ticket-small">Keep this ticket or a screenshot. Tickets are private to your account and the shop admin. Collection is subject to stock confirmation.</p>
              {!all && <CancelOrder order={order} user={user} onSaved={() => setRevision((value) => value + 1)} />}
              {tickets.admin && all && <AdminControls order={order} user={user} onSaved={() => setRevision((value) => value + 1)} />}
            </article>
          ))}
          {tickets?.orders.length === 100 && <p>Showing the latest 100 tickets.</p>}
        </>
      )}
    </>
  );
}
