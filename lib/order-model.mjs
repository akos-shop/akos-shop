import { products } from '../app/products-data.mjs';
import { bankTransferStatus, refundPolicyVersion } from '../app/checkout-rules.mjs';

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function orderItems(input, catalogue = products) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new OrderError('Your cart is invalid.');
  const entries = Object.entries(input);
  if (!entries.length || entries.length > catalogue.length) throw new OrderError('Your cart is empty or invalid.');
  const items = entries.map(([id, quantity]) => {
    const product = catalogue.find((item) => item.id === id);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new OrderError('Choose between 1 and 20 of each product.');
    if (product.stock === 0) throw new OrderError(`${product.name} is sold out. Remove it from your cart to continue.`);
    if (product.stock !== null && product.stock !== undefined && quantity > product.stock) throw new OrderError(`Only ${product.stock} × ${product.name} available.`);
    return { id, name: product.name, unit: product.unit, price: product.price, quantity };
  });
  if (items.reduce((sum, item) => sum + item.quantity, 0) > 40) throw new OrderError('Orders are limited to 40 items.');
  return items;
}

export function checkoutAgreement(input) {
  if (input.refundPolicyAccepted !== refundPolicyVersion) throw new OrderError('Please read and tick the refund information box.');
  if (input.collectionAccepted !== true) throw new OrderError('Please confirm the collection conditions.');
  if (!['cash', 'bank'].includes(input.requestedPayment)) throw new OrderError('Choose cash or bank transfer.');
  let method = 'cash';
  let bankDeclaration = null;
  if (input.requestedPayment === 'bank') {
    const state = bankTransferStatus(input.bankDeclaration);
    if (state === 'unanswered') throw new OrderError('Choose your bank/account in the transfer check.');
    method = state === 'eligible' ? 'bank' : 'cash';
    if (method === 'cash' && input.cashFallbackAccepted !== true) throw new OrderError('This account has not passed the transfer self-check. Confirm cash on collection instead.');
    bankDeclaration = {
      provider: input.bankDeclaration.provider,
      canSend: input.bankDeclaration.canSend === true,
      monzoEnabled: input.bankDeclaration.provider === 'monzo-under16' && input.bankDeclaration.monzoEnabled === true,
    };
  }
  if (input.paymentMethod !== method) throw new OrderError('Your payment choice changed. Please review it and try again.');
  return { paymentMethod: method, refundPolicyVersion, bankDeclaration };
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
  if (!['Not scheduled', 'Ready for collection', 'Collected', 'Cancelled', 'Cancellation requested'].includes(collection)) throw new OrderError('Invalid collection status.');
  if (collection === 'Collected' && payment !== 'Paid') throw new OrderError('Confirm payment before marking an order collected.');
  const note = update.collectionNote ?? order.collectionNote;
  if (typeof note !== 'string' || note.length > 300) throw new OrderError('Collection instructions must be 300 characters or fewer.');
  return { paymentStatus: payment, collectionStatus: collection, collectionNote: note.trim() };
}

export function customerCancellation(order, uid, transferSent) {
  if (order.uid !== uid) throw new OrderError('Ticket not found.', 404);
  if (order.collectionStatus === 'Collected') throw new OrderError('This order has been collected. Contact the shop about any issue.', 409);
  if (['Cancelled', 'Cancellation requested'].includes(order.collectionStatus)) return { collectionStatus: order.collectionStatus };
  if (order.paymentStatus === 'Paid') return { collectionStatus: 'Cancellation requested' };
  if (order.paymentMethod === 'bank' && typeof transferSent !== 'boolean') throw new OrderError('Confirm whether you have already sent the bank transfer.');
  return { collectionStatus: order.paymentMethod === 'bank' && transferSent ? 'Cancellation requested' : 'Cancelled' };
}

export function ticketVersionFilter(order) {
  return { _id: order._id, uid: order.uid, paymentStatus: order.paymentStatus, collectionStatus: order.collectionStatus };
}
