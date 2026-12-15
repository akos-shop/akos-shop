import { createHash } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { OrderError } from './order-model.mjs';
import { safeErrorDetails } from './order-diagnostics.mjs';

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
let connection;

function notificationEmail() {
  return process.env.ORDER_NOTIFICATION_EMAIL || process.env.ORDER_NOTIFCATION_EMAIL;
}

export function configured() {
  return Boolean(process.env.MONGODB_URI && process.env.ADMIN_FIREBASE_UID && process.env.RESEND_API_KEY && notificationEmail());
}

export function bankDetails() {
  const { BANK_ACCOUNT_NAME: name, BANK_SORT_CODE: sortCode, BANK_ACCOUNT_NUMBER: accountNumber } = process.env;
  return name && sortCode && accountNumber ? { name, sortCode, accountNumber } : null;
}

export async function authenticate(request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new OrderError('Please sign in to view or place orders.', 401);
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'], issuer: 'https://securetoken.google.com/akos-152a1', audience: 'akos-152a1',
      requiredClaims: ['sub', 'iat', 'exp', 'auth_time'],
    });
    if (!payload.sub || payload.sub.length > 128 || typeof payload.email !== 'string') throw new Error('Invalid identity');
    trackUser(payload);
    return { uid: payload.sub, email: payload.email, admin: payload.sub === process.env.ADMIN_FIREBASE_UID };
  } catch {
    throw new OrderError('Your sign-in expired. Sign in again and retry.', 401);
  }
}

async function trackUser(payload) {
  if (!configured()) return;
  try {
    const update = {
      $set: { email: payload.email, lastSeenAt: new Date(), updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    };
    if (typeof payload.name === 'string' && payload.name.trim()) update.$set.name = payload.name.trim().slice(0, 120);
    await (await database()).collection('users').updateOne({ _id: payload.sub }, update, { upsert: true });
  } catch { /* directory listing is best-effort */ }
}

export async function database() {
  if (!configured()) throw new OrderError('Ordering is not enabled yet. Please try again once setup is complete.', 503);
  if (!connection) {
    connection = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 }).connect().catch((error) => { connection = undefined; throw error; });
  }
  return (await connection).db('akos');
}

export function orderId(uid, requestId) {
  return `AKOS-${createHash('sha256').update(`${uid}:${requestId}`).digest('hex').slice(0, 12).toUpperCase()}`;
}

export function response(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function failure(error) {
  if (!(error instanceof OrderError)) console.error('Order service failure', safeErrorDetails(error));
  return response({ error: error instanceof OrderError ? error.message : 'The order service is unavailable. Please retry shortly.' }, error instanceof OrderError ? error.status : 503);
}

export async function notifyOrder(order, event = 'created') {
  const title = event === 'cancellation' ? `AKOS ${order.collectionStatus.toLowerCase()}` : 'New AKOS ticket';
  const text = [
    `${title}: ${order._id}`, `Name: ${order.name}`, `Email: ${order.email}`,
    ...order.items.map((item) => `${item.quantity} × ${item.name} (£${(item.price / 100).toFixed(2)} /${item.unit})`),
    `Total: £${(order.total / 100).toFixed(2)}`, `Payment: ${order.paymentStatus}`,
    ...(order.offer ? [`Offer applied: ${order.offer.description}${order.offer.saving ? ` — customer saved £${(order.offer.saving / 100).toFixed(2)}` : ''}`] : []),
    `Collection: ${order.collectionStatus}. ${order.collectionNote || 'Contact the customer to arrange collection or discuss cancellation.'}`,
    'A cancellation does not reverse a bank transfer or issue a refund. Check any payment already received.',
    'Check your bank before marking a transfer paid. Manage tickets at https://akos-sweets.vercel.app/orders/',
  ].join('\n');
  const result = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${event}-${order._id}-${createHash('sha256').update(text).digest('hex').slice(0, 16)}` },
    body: JSON.stringify({ from: process.env.ORDER_FROM_EMAIL || 'AKOS <onboarding@resend.dev>', to: [notificationEmail()], subject: `${title}: ${order._id}`, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error('Email delivery request failed');
}
