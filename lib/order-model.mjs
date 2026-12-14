import { products } from '../app/products-data.mjs';

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function orderItems(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new OrderError('Your cart is invalid.');
  const entries = Object.entries(input);
  if (!entries.length || entries.length > products.length) throw new OrderError('Your cart is empty or invalid.');
  const items = entries.map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new OrderError('Choose between 1 and 20 of each product.');
    return { id, name: product.name, unit: product.unit, price: product.price, quantity };
  });
  if (items.reduce((sum, item) => sum + item.quantity, 0) > 40) throw new OrderError('Orders are limited to 40 items.');
  return items;
}

export function paymentStatus(method) {
  if (!['cash', 'bank'].includes(method)) throw new OrderError('Choose cash or bank transfer.');
  return method === 'cash' ? 'Cash due' : 'Awaiting transfer';
}

export function validateUpdate(order, update) {
  const payment = update.paymentStatus ?? order.paymentStatus;
  const collection = update.collectionStatus ?? order.collectionStatus;
  const allowedPayments = order.paymentMethod === 'cash' ? ['Cash due', 'Paid'] : ['Awaiting transfer', 'Paid'];
  if (!allowedPayments.includes(payment)) throw new OrderError('Invalid payment status.');
  if (!['Not scheduled', 'Ready for collection', 'Collected', 'Cancelled'].includes(collection)) throw new OrderError('Invalid collection status.');
  if (collection === 'Collected' && payment !== 'Paid') throw new OrderError('Confirm payment before marking an order collected.');
  const note = update.collectionNote ?? order.collectionNote;
  if (typeof note !== 'string' || note.length > 300) throw new OrderError('Collection instructions must be 300 characters or fewer.');
  return { paymentStatus: payment, collectionStatus: collection, collectionNote: note.trim() };
}
