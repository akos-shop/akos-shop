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
