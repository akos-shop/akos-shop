import { authenticate, bankDetails, database, failure, notifyOrder, orderId, response } from '../../../lib/order-server.mjs';
import { catalogue, releaseStock, reserveStock } from '../../../lib/product-server.mjs';
import { checkoutAgreement, customerCancellation, OrderError, orderItems, paymentStatus, ticketVersionFilter, validateUpdate } from '../../../lib/order-model.mjs';

export const runtime = 'nodejs';

async function body(request) {
  const text = await request.text();
  if (text.length > 8000) throw new OrderError('Request too large.', 413);
  try { return JSON.parse(text); } catch { throw new OrderError('Invalid request.'); }
}

export async function GET(request) {
  try {
    const user = await authenticate(request);
    const db = await database();
    const admin = user.admin && new URL(request.url).searchParams.get('all') === 'true';
    const orders = await db.collection('orders').find(admin ? {} : { uid: user.uid }, { projection: { uid: 0, requestId: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
    return response({ orders, admin: user.admin, bank: orders.some((order) => order.paymentMethod === 'bank') ? bankDetails() : null });
  } catch (error) { return failure(error); }
}

export async function POST(request) {
  try {
    const user = await authenticate(request);
    const input = await body(request);
    if (!input || typeof input !== 'object') throw new OrderError('Invalid request.');
    if (typeof input.requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.requestId)) throw new OrderError('Invalid checkout reference.');
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 80) throw new OrderError('Enter your name (80 characters maximum).');
    const items = orderItems(input.items, await catalogue());
    const agreement = checkoutAgreement(input);
    const status = paymentStatus(agreement.paymentMethod);
    if (agreement.paymentMethod === 'bank' && !bankDetails()) throw new OrderError('Bank transfer is not enabled yet. You can reserve and pay cash instead.');
    const db = await database();
    const orders = db.collection('orders');
    const id = orderId(user.uid, input.requestId);
    const existing = await orders.findOne({ _id: id, uid: user.uid });
    if (existing) return response({ id, notificationStatus: existing.notificationStatus });
    const now = new Date();
    try {
      await db.collection('checkoutLimits').updateOne({ _id: user.uid, nextAt: { $lte: now } }, { $set: { nextAt: new Date(now.getTime() + 60000) } }, { upsert: true });
    } catch (error) {
      if (error.code === 11000) throw new OrderError('Please wait a minute before placing another order.', 429);
      throw error;
    }
    const order = {
      _id: id, uid: user.uid, name: input.name.trim(), email: user.email, items,
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      ...agreement, refundPolicyAcceptedAt: now, collectionAcceptedAt: now, paymentStatus: status,
      collectionStatus: 'Not scheduled', collectionNote: '', createdAt: now, notificationStatus: 'pending',
    };
    const reserved = await reserveStock(items);
    order.reservedStock = reserved;
    try {
      await orders.insertOne(order);
    } catch (error) {
      await releaseStock(reserved).catch(() => {});
      throw error;
    }
    try {
      await notifyOrder(order);
      order.notificationStatus = 'sent';
    } catch { order.notificationStatus = 'failed'; }
    await orders.updateOne({ _id: id }, { $set: { notificationStatus: order.notificationStatus } });
    return response({ id, notificationStatus: order.notificationStatus }, 201);
  } catch (error) { return failure(error); }
}

export async function PATCH(request) {
  try {
    const user = await authenticate(request);
    const input = await body(request);
    if (!input || typeof input.id !== 'string' || !/^AKOS-[A-F0-9]{12}$/.test(input.id)) throw new OrderError('Invalid ticket.');
    const cancel = input.action === 'cancel';
    if (!cancel && !user.admin) throw new OrderError('Admin access required.', 403);
    const db = await database();
    const orders = db.collection('orders');
    const order = await orders.findOne({ _id: input.id, ...(cancel ? { uid: user.uid } : {}) });
    if (!order) throw new OrderError('Ticket not found.', 404);
    if (cancel) {
      const update = customerCancellation(order, user.uid, input.transferSent);
      if (update.collectionStatus === order.collectionStatus) return response({ ok: true, collectionStatus: order.collectionStatus });
      const changed = await orders.updateOne(ticketVersionFilter(order), {
        $set: { ...update, updatedAt: new Date(), customerReportedTransfer: input.transferSent === true, cancellationNotificationStatus: 'pending' },
        ...(update.collectionStatus === 'Cancelled' ? { $unset: { reservedStock: '' } } : {}),
      });
      if (!changed.matchedCount) throw new OrderError('This ticket changed. Refresh and try again.', 409);
      if (update.collectionStatus === 'Cancelled') await releaseStock(order.reservedStock).catch(() => {});
      let cancellationNotificationStatus = 'sent';
      try { await notifyOrder({ ...order, ...update }, 'cancellation'); } catch { cancellationNotificationStatus = 'failed'; }
      await orders.updateOne({ _id: order._id }, { $set: { cancellationNotificationStatus } });
      return response({ ok: true, collectionStatus: update.collectionStatus });
    }
    if (['retry-email', 'retry-cancellation-email'].includes(input.action)) {
      const cancellation = input.action === 'retry-cancellation-email';
      if (cancellation && !order.cancellationNotificationStatus) throw new OrderError('No cancellation notification exists.');
      await notifyOrder(order, cancellation ? 'cancellation' : 'created');
      await orders.updateOne({ _id: order._id }, { $set: { [cancellation ? 'cancellationNotificationStatus' : 'notificationStatus']: 'sent' } });
    } else {
      const update = validateUpdate(order, input);
      const changed = await orders.updateOne(ticketVersionFilter(order), {
        $set: { ...update, updatedAt: new Date() },
        ...(update.collectionStatus === 'Cancelled' ? { $unset: { reservedStock: '' } } : {}),
      });
      if (!changed.matchedCount) throw new OrderError('This ticket changed. Refresh and try again.', 409);
      if (update.collectionStatus === 'Cancelled' && order.collectionStatus !== 'Cancelled') await releaseStock(order.reservedStock).catch(() => {});
    }
    return response({ ok: true });
  } catch (error) { return failure(error); }
}
