import { OrderError } from './order-model.mjs';

export const productIdPattern = /^[a-z0-9][a-z0-9-]{1,47}$/;
export const units = ['bag', 'can', 'each'];
export const categories = ['Sweets', 'Drinks', 'Other'];
export const productImages = [
  '/products/strawberry-pencils.webp',
  '/products/blue-mix.webp',
  '/products/fizzy-mix.webp',
  '/products/gummy-mix.webp',
  '/products/diet-pepsi.webp',
];

export function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
}

export function productInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new OrderError('Invalid product.');
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 60) throw new OrderError('Enter a product name (60 characters maximum).');
  if (!units.includes(input.unit)) throw new OrderError('Choose a valid sell unit.');
  if (!Number.isInteger(input.price) || input.price < 1 || input.price > 10000) throw new OrderError('Enter a price between 1p and £100.');
  const category = categories.includes(input.category) ? input.category : 'Sweets';
  const stock = input.stock === null || input.stock === undefined || input.stock === '' ? null : Number(input.stock);
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 9999)) throw new OrderError('Stock must be a whole number from 0 to 9999, or blank for untracked.');
  const image = typeof input.image === 'string' ? input.image : '';
  if (image && !productImages.includes(image)) throw new OrderError('Choose one of the listed product images.');
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length > 300) throw new OrderError('Description must be 300 characters or fewer.');
  const order = Number.isInteger(input.order) && input.order >= 0 && input.order <= 999 ? input.order : 99;
  return { name, unit: input.unit, price: input.price, category, stock, image, description, order };
}

export function newProduct(input) {
  const product = productInput(input);
  const id = typeof input.id === 'string' && input.id ? input.id.trim() : slugify(product.name);
  if (!productIdPattern.test(id)) throw new OrderError('Product IDs use lowercase letters, numbers and dashes only.');
  return { _id: id, ...product, active: true, createdAt: new Date(), updatedAt: new Date() };
}

export function publicProduct(product) {
  return {
    id: product._id ?? product.id,
    name: product.name,
    unit: product.unit,
    price: product.price,
    category: product.category || 'Sweets',
    stock: product.stock ?? null,
    order: product.order ?? 99,
    image: product.image || '',
    description: product.description || '',
    ...(product.active === false ? { active: false } : {}),
  };
}
