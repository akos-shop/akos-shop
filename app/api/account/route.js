import { authenticate, database, failure, response } from '../../../lib/order-server.mjs';
import { OrderError } from '../../../lib/order-model.mjs';

export const runtime = 'nodejs';

async function body(request) {
  const text = await request.text();
  if (text.length > 250000) throw new OrderError('That image is too large. Pick a smaller photo.', 413);
  try { return JSON.parse(text); } catch { throw new OrderError('Invalid request.'); }
}

export async function GET(request) {
  try {
    const user = await authenticate(request);
    const db = await database();
    const doc = await db.collection('users').findOne({ _id: user.uid }, { projection: { photo: 1 } });
    return response({ photo: doc?.photo || null });
  } catch (error) { return failure(error); }
}

export async function PATCH(request) {
  try {
    const user = await authenticate(request);
    const input = await body(request);
    const photo = input && typeof input === 'object' ? input.photo : undefined;
    if (photo !== null && (typeof photo !== 'string' || !photo.startsWith('data:image/') || photo.length > 200000)) {
      throw new OrderError('Profile photos must be images under 150KB.');
    }
    const db = await database();
    await db.collection('users').updateOne(
      { _id: user.uid },
      { $set: { photo, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    return response({ ok: true });
  } catch (error) { return failure(error); }
}
