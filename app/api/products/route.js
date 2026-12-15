import { authenticate, failure, response } from '../../../lib/order-server.mjs';
import { adjustStock, catalogue, createProduct, setProductActive, updateProduct } from '../../../lib/product-server.mjs';
import { OrderError } from '../../../lib/order-model.mjs';

export const runtime = 'nodejs';

async function body(request) {
  const text = await request.text();
  if (text.length > 8000) throw new OrderError('Request too large.', 413);
  try { return JSON.parse(text); } catch { throw new OrderError('Invalid request.'); }
}

async function adminUser(request) {
  const user = await authenticate(request);
  if (!user.admin) throw new OrderError('Admin access required.', 403);
  return user;
}

export async function GET(request) {
  let admin = false;
  if (request.headers.get('authorization')) {
    try { admin = (await authenticate(request)).admin; } catch { admin = false; }
  }
  return response({ products: await catalogue({ includeInactive: admin }), admin });
}

export async function POST(request) {
  try {
    await adminUser(request);
    const product = await createProduct(await body(request));
    return response({ product }, 201);
  } catch (error) { return failure(error); }
}

export async function PATCH(request) {
  try {
    await adminUser(request);
    const input = await body(request);
    if (!input || typeof input.id !== 'string') throw new OrderError('Invalid product.');
    if (input.action === 'retire' || input.action === 'restore') {
      await setProductActive(input.id, input.action === 'restore');
      return response({ ok: true });
    }
    if (input.action === 'stock') {
      const product = await adjustStock(input.id, input.delta);
      return response({ product });
    }
    const product = await updateProduct(input.id, input);
    return response({ product });
  } catch (error) { return failure(error); }
}
