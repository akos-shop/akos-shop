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
    if (!input || typeof input !== 'object') throw new OrderError('Invalid request.');
    const set = { updatedAt: new Date() };
    if (input.photo !== undefined) {
      if (input.photo !== null && (typeof input.photo !== 'string' || !input.photo.startsWith('data:image/') || input.photo.length > 200000)) {
        throw new OrderError('Profile photos must be images under 150KB.');
      }
      set.photo = input.photo;
    }
    if (input.firstName !== undefined || input.lastName !== undefined) {
      const first = typeof input.firstName === 'string' ? input.firstName.trim() : '';
      const last = typeof input.lastName === 'string' ? input.lastName.trim() : '';
      if (!first || !last || first.length > 40 || last.length > 40) throw new OrderError('Enter your first and last name (40 characters each maximum).');
      set.firstName = first;
      set.lastName = last;
      set.name = `${first} ${last}`;
    }
    const db = await database();
    await db.collection('users').updateOne(
      { _id: user.uid },
      { $set: set, $setOnInsert: { createdAt: new Date(), email: user.email } },
      { upsert: true },
    );
    return response({ ok: true });
  } catch (error) { return failure(error); }
}
