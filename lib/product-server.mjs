import { products as defaults } from '../app/products-data.mjs';
import { configured, database } from './order-server.mjs';
import { newProduct, productInput, publicProduct } from './product-model.mjs';
import { OrderError } from './order-model.mjs';
import { safeErrorDetails } from './order-diagnostics.mjs';

let cache;

function seedDocs() {
  const now = new Date();
  return defaults.map((product) => ({
    _id: product.id,
    name: product.name,
    unit: product.unit,
    price: product.price,
    category: product.category,
    stock: product.stock,
    order: product.order,
    image: product.image,
    description: product.description,
    active: true,
    createdAt: now,
    updatedAt: now,
  }));
}

function sorted(list) {
  return list.slice().sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name));
}

async function loadAll() {
  if (!configured()) return defaults.map((product) => ({ _id: product.id, ...product }));
  const db = await database();
  const collection = db.collection('products');
  if (await collection.estimatedDocumentCount() === 0) {
    try { await collection.insertMany(seedDocs(), { ordered: false }); } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  return collection.find({}).toArray();
}

export async function catalogue({ includeInactive = false, maxAge = 30000 } = {}) {
  if (cache && cache.at + maxAge > Date.now() && (includeInactive ? cache.all : cache.active)) {
    return (includeInactive ? cache.all : cache.active).map(publicProduct);
  }
  let docs;
  try {
    docs = await loadAll();
  } catch (error) {
    console.error('Catalogue load failure', safeErrorDetails(error));
    if (!cache) docs = defaults.map((product) => ({ _id: product.id, ...product }));
  }
  if (docs) {
    const all = sorted(docs.map((doc) => ({ _id: doc._id ?? doc.id, ...doc })));
    cache = { at: Date.now(), all, active: all.filter((product) => product.active !== false) };
  }
  return (includeInactive ? cache.all : cache.active).map(publicProduct);
}

export async function createProduct(input) {
  if (!configured()) throw new OrderError('The product service is not enabled yet.', 503);
  const product = newProduct(input);
  const db = await database();
  try {
    await db.collection('products').insertOne(product);
  } catch (error) {
    if (error.code === 11000) throw new OrderError('A product with this ID already exists.', 409);
    throw error;
  }
  cache = undefined;
  return publicProduct(product);
}

export async function updateProduct(id, input) {
  if (!configured()) throw new OrderError('The product service is not enabled yet.', 503);
  const fields = productInput(input);
  const db = await database();
  const result = await db.collection('products').findOneAndUpdate(
    { _id: id },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!result) throw new OrderError('Product not found.', 404);
  cache = undefined;
  return publicProduct(result);
}

export async function setProductActive(id, active) {
  if (!configured()) throw new OrderError('The product service is not enabled yet.', 503);
  const db = await database();
  const result = await db.collection('products').updateOne({ _id: id }, { $set: { active: active === true, updatedAt: new Date() } });
  if (!result.matchedCount) throw new OrderError('Product not found.', 404);
  cache = undefined;
}

export async function reserveStock(items) {
  if (!configured()) return;
  const collection = (await database()).collection('products');
  const applied = [];
  try {
    for (const item of items) {
      const doc = await collection.findOne({ _id: item.id }, { projection: { name: 1, stock: 1 } });
      if (!doc || !Number.isInteger(doc.stock)) continue;
      const changed = await collection.updateOne(
        { _id: item.id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity }, $set: { updatedAt: new Date() } },
      );
      if (!changed.matchedCount) {
        const current = await collection.findOne({ _id: item.id }, { projection: { stock: 1 } });
        const left = current?.stock ?? 0;
        throw new OrderError(left === 0
          ? `${doc.name} is sold out. Remove it from your cart to continue.`
          : `Only ${left} × ${doc.name} available.`);
      }
      applied.push(item);
    }
  } catch (error) {
    for (const item of applied) {
      try { await collection.updateOne({ _id: item.id }, { $inc: { stock: item.quantity } }); } catch { /* best-effort rollback */ }
    }
    throw error;
  }
  if (applied.length) cache = undefined;
  return applied;
}

export async function releaseStock(items) {
  if (!configured() || !Array.isArray(items) || !items.length) return;
  const collection = (await database()).collection('products');
  let touched = false;
  for (const item of items) {
    try {
      const changed = await collection.updateOne(
        { _id: item.id, stock: { $ne: null } },
        { $inc: { stock: item.quantity }, $set: { updatedAt: new Date() } },
      );
      touched = touched || changed.modifiedCount > 0;
    } catch { /* best-effort restock */ }
  }
  if (touched) cache = undefined;
}

export async function adjustStock(id, delta) {
  if (!configured()) throw new OrderError('The product service is not enabled yet.', 503);
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 999) throw new OrderError('Invalid stock change.');
  const collection = (await database()).collection('products');
  const result = await collection.findOneAndUpdate(
    { _id: id, stock: delta < 0 ? { $gte: -delta } : { $ne: null } },
    { $inc: { stock: delta }, $set: { updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!result) {
    const doc = await collection.findOne({ _id: id }, { projection: { stock: 1 } });
    if (!doc) throw new OrderError('Product not found.', 404);
    if (!Number.isInteger(doc.stock)) throw new OrderError('Stock is not tracked for this product. Set a number via Edit first.');
    throw new OrderError(`Only ${doc.stock} in stock.`);
  }
  cache = undefined;
  return publicProduct(result);
}
