import { authenticate, database, failure, response } from '../../../lib/order-server.mjs';
import { OrderError } from '../../../lib/order-model.mjs';
import { describeOffer, discountInput } from '../../../lib/discount-model.mjs';
import { rankFor } from '../../../lib/rank.mjs';
import { catalogue } from '../../../lib/product-server.mjs';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';

async function body(request) {
  const text = await request.text();
  if (text.length > 4000) throw new OrderError('Request too large.', 413);
  try { return JSON.parse(text); } catch { throw new OrderError('Invalid request.'); }
}

function publicOffer(doc, catalogueList) {
  const product = doc.productId ? catalogueList.find((item) => item.id === doc.productId) : null;
  const offer = { ...doc, name: product?.name };
  return {
    id: doc._id, type: doc.type, scope: doc.scope, productId: doc.productId, productName: product?.name,
    quantity: doc.quantity, percent: doc.percent, issuedAt: doc.issuedAt, expiresAt: doc.expiresAt,
    usedAt: doc.usedAt, uid: doc.uid, orderId: doc.orderId, description: describeOffer(offer),
  };
}

export async function GET(request) {
  try {
    const user = await authenticate(request);
    const db = await database();
    const now = new Date();
    const list = await catalogue();
    if (user.admin && new URL(request.url).searchParams.get('all') === 'true') {
      const [discounts, users, counts] = await Promise.all([
        db.collection('discounts').find({}).sort({ createdAt: -1 }).limit(100).toArray(),
        db.collection('users').find({}, { projection: { email: 1, name: 1, firstName: 1, lastName: 1 } }).sort({ email: 1 }).limit(500).toArray(),
        db.collection('orders').aggregate([
          { $match: { collectionStatus: { $ne: 'Cancelled' } } },
          { $group: { _id: '$uid', orders: { $sum: 1 } } },
        ]).toArray(),
      ]);
      const orderCounts = new Map(counts.map((entry) => [entry._id, entry.orders]));
      return response({
        discounts: discounts.map((doc) => publicOffer(doc, list)),
        users: users.map((doc) => ({
          uid: doc._id, email: doc.email, name: doc.name || [doc.firstName, doc.lastName].filter(Boolean).join(' ') || null,
          orders: orderCounts.get(doc._id) || 0, rank: rankFor(orderCounts.get(doc._id) || 0, doc._id === process.env.ADMIN_FIREBASE_UID),
        })),
        products: list.map((product) => ({ id: product.id, name: product.name })),
        admin: true,
      });
    }
    const [discounts, orderCount] = await Promise.all([
      db.collection('discounts').find({ uid: user.uid, usedAt: null, expiresAt: { $gt: now } }).sort({ expiresAt: 1 }).limit(10).toArray(),
      db.collection('orders').countDocuments({ uid: user.uid, collectionStatus: { $ne: 'Cancelled' } }),
    ]);
    return response({ offers: discounts.map((doc) => publicOffer(doc, list)), orderCount, rank: rankFor(orderCount, user.admin) });
  } catch (error) { return failure(error); }
}

export async function POST(request) {
  try {
    const user = await authenticate(request);
    if (!user.admin) throw new OrderError('Admin access required.', 403);
    const list = await catalogue();
    const fields = discountInput(await body(request), list);
    const db = await database();
    if (!await db.collection('users').findOne({ _id: fields.uid }, { projection: { _id: 1 } })) throw new OrderError('That customer is not registered yet.');
    const now = new Date();
    const doc = { _id: randomUUID(), ...fields, issuedAt: now, expiresAt: new Date(now.getTime() + fields.days * 86400000), usedAt: null, orderId: null, createdAt: now };
    await db.collection('discounts').insertOne(doc);
    return response({ offer: publicOffer(doc, list) }, 201);
  } catch (error) { return failure(error); }
}

export async function PATCH(request) {
  try {
    const user = await authenticate(request);
    if (!user.admin) throw new OrderError('Admin access required.', 403);
    const input = await body(request);
    if (!input || typeof input.id !== 'string' || input.action !== 'revoke') throw new OrderError('Invalid request.');
    const db = await database();
    const changed = await db.collection('discounts').updateOne({ _id: input.id, usedAt: null }, { $set: { expiresAt: new Date(0), updatedAt: new Date() } });
    if (!changed.matchedCount) throw new OrderError('Offer not found or already used.', 404);
    return response({ ok: true });
  } catch (error) { return failure(error); }
}
