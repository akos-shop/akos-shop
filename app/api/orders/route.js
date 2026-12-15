import { authenticate, bankDetails, database, failure, notifyOrder, orderId, response } from '../../../lib/order-server.mjs';
import { catalogue, releaseStock, reserveStock } from '../../../lib/product-server.mjs';
import { checkoutAgreement, customerCancellation, OrderError, orderItems, paymentStatus, ticketVersionFilter, validateUpdate } from '../../../lib/order-model.mjs';
import { applyOffer, describeOffer } from '../../../lib/discount-model.mjs';
import { nextRank, rankFor } from '../../../lib/rank.mjs';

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
    const orderCount = admin ? orders.length : await db.collection('orders').countDocuments({ uid: user.uid, collectionStatus: { $ne: 'Cancelled' } });
    return response({ orders, admin: user.admin, rank: rankFor(orderCount, user.admin), orderCount, next: nextRank(orderCount), bank: orders.some((order) => order.paymentMethod === 'bank') ? bankDetails() : null });
  } catch (error) { return failure(error); }
}

export async function POST(request) {
  try {
    const user = await authenticate(request);
    const input = await body(request);
    if (!input || typeof input !== 'object') throw new OrderError('Invalid request.');
    if (typeof input.requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.requestId)) throw new OrderError('Invalid checkout reference.');
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 80) throw new OrderError('Enter your name (80 characters maximum).');
    const catalogueList = await catalogue();
    const items = input.items && Object.keys(input.items).length ? orderItems(input.items, catalogueList) : [];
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
    if (input.offerId !== undefined && input.offerId !== null) {
      if (typeof input.offerId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.offerId)) throw new OrderError('Invalid offer.');
      const candidate = await db.collection('discounts').findOne({ _id: input.offerId, uid: user.uid });
      if (!candidate || candidate.usedAt || candidate.expiresAt <= now) throw new OrderError('That offer is no longer available.', 410);
      const product = candidate.productId ? catalogueList.find((item) => item.id === candidate.productId) : null;
      if (!items.length && candidate.type === 'discount' && candidate.scope === 'item' && product) {
        order.items = [{ id: product.id, name: product.name, unit: product.unit, price: product.price, quantity: 1 }];
        order.total = product.price;
      }
      const attempt = applyOffer(order.items, { ...candidate, name: product?.name }, catalogueList);
      if (!attempt) throw new OrderError('That offer cannot be used for this order.');
      const claimed = await db.collection('discounts').findOneAndUpdate(
        { _id: candidate._id, usedAt: null, expiresAt: { $gt: now } },
        { $set: { usedAt: now } },
        { returnDocument: 'after' },
      );
      if (!claimed) throw new OrderError('That offer was just used.', 409);
      const saving = candidate.type === 'coupon' ? product.price * candidate.quantity : attempt.saving;
      order.items = attempt.items;
      order.total -= attempt.saving;
      order.offer = { id: claimed._id, type: candidate.type, description: describeOffer({ ...candidate, name: product?.name }), saving };
    }
    if (!order.items.length) throw new OrderError('Your cart is empty. Add items or choose a free-item coupon.');
    const reserved = await reserveStock(order.items);
    order.reservedStock = reserved;
    try {
      await orders.insertOne(order);
    } catch (error) {
      await releaseStock(reserved).catch(() => {});
      if (order.offer) await db.collection('discounts').updateOne({ _id: order.offer.id }, { $set: { usedAt: null } }).catch(() => {});
      throw error;
    }
    if (order.offer) await db.collection('discounts').updateOne({ _id: order.offer.id }, { $set: { orderId: id } }).catch(() => {});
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
