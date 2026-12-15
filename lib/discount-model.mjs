import { OrderError } from './order-model.mjs';

export const discountScopes = ['item', 'any', 'basket'];

export function discountInput(input, catalogue) {
  if (!input || typeof input !== 'object') throw new OrderError('Invalid offer.');
  if (typeof input.uid !== 'string' || !input.uid || input.uid.length > 128) throw new OrderError('Choose a customer.');
  const days = Number(input.days);
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new OrderError('Choose between 1 and 365 days.');
  const product = (id) => {
    const found = catalogue.find((item) => item.id === id);
    if (!found) throw new OrderError('Choose a valid product.');
    return found;
  };
  if (input.type === 'coupon') {
    const quantity = Number(input.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new OrderError('Choose between 1 and 20 items.');
    const item = product(input.productId);
    return { type: 'coupon', uid: input.uid, productId: item.id, quantity, days };
  }
  if (input.type === 'discount') {
    const percent = Number(input.percent);
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) throw new OrderError('Choose a whole percent from 1 to 100.');
    if (!discountScopes.includes(input.scope)) throw new OrderError('Choose what the discount applies to.');
    const result = { type: 'discount', uid: input.uid, percent, scope: input.scope, days };
    if (input.scope === 'item') result.productId = product(input.productId).id;
    return result;
  }
  throw new OrderError('Choose a coupon or a discount.');
}

export function describeOffer(offer) {
  if (!offer) return '';
  if (offer.type === 'coupon') return `Free ${offer.quantity} × ${offer.name || offer.productId}`;
  const label = offer.scope === 'basket' ? 'whole basket' : offer.scope === 'any' ? 'one item' : (offer.name || offer.productId);
  return `${offer.percent}% off ${label}`;
}

// Returns adjusted order contents or null when the offer cannot apply.
export function applyOffer(items, offer, catalogue) {
  if (offer.type === 'coupon') {
    const product = catalogue.find((item) => item.id === offer.productId);
    if (!product) return null;
    if (Number.isInteger(product.stock) && offer.quantity > product.stock) return null;
    return { items: [...items, { id: product.id, name: product.name, unit: product.unit, price: 0, quantity: offer.quantity, free: true }], saving: 0 };
  }
  const targets = offer.scope === 'basket' ? items
    : offer.scope === 'any' ? [items.reduce((best, item) => (item.price * item.quantity > best.price * best.quantity ? item : best))]
    : items.filter((item) => item.id === offer.productId);
  if (!targets.length) return null;
  const saving = Math.floor(targets.reduce((sum, item) => sum + item.price * item.quantity, 0) * offer.percent / 100);
  return saving > 0 ? { items, saving } : null;
}
