import test from 'node:test';
import assert from 'node:assert/strict';
import { orderItems, paymentStatus, validateUpdate } from './order-model.mjs';
import { authenticate, orderId } from './order-server.mjs';

const bankOrder = { paymentMethod: 'bank', paymentStatus: 'Awaiting transfer', collectionStatus: 'Not scheduled', collectionNote: '' };

test('server calculates product prices instead of accepting client prices', () => {
  const items = orderItems({ 'diet-pepsi': 2, 'blue-mix': 3 });
  assert.equal(items.reduce((sum, item) => sum + item.price * item.quantity, 0), 375);
  assert.throws(() => orderItems({ price: 1 }));
});

test('empty, unknown, negative, fractional and oversized orders are rejected', () => {
  for (const input of [null, [], {}, { fake: 1 }, { 'diet-pepsi': -1 }, { 'diet-pepsi': 0 }, { 'diet-pepsi': '2' }, { 'diet-pepsi': 1.5 }, { 'diet-pepsi': 21 }, { 'diet-pepsi': 20, 'blue-mix': 20, 'fizzy-mix': 1 }]) assert.throws(() => orderItems(input));
});

test('payment choice never marks a new order paid', () => {
  assert.equal(paymentStatus('bank'), 'Awaiting transfer');
  assert.equal(paymentStatus('cash'), 'Cash due');
  assert.throws(() => paymentStatus('paid'));
});

test('collection requires payment and validates admin statuses', () => {
  assert.throws(() => validateUpdate(bankOrder, { collectionStatus: 'Collected' }));
  assert.throws(() => validateUpdate(bankOrder, { paymentStatus: 'Cash due' }));
  assert.throws(() => validateUpdate(bankOrder, { collectionStatus: 'Invented' }));
  assert.throws(() => validateUpdate(bankOrder, { collectionNote: 'x'.repeat(301) }));
  assert.deepEqual(validateUpdate(bankOrder, { paymentStatus: 'Paid', collectionStatus: 'Collected' }), { paymentStatus: 'Paid', collectionStatus: 'Collected', collectionNote: '' });
});

test('ticket references fit a UK payment reference and are stable for retries', () => {
  const id = orderId('user-one', 'request-one');
  assert.equal(id.length, 17);
  assert.equal(id, orderId('user-one', 'request-one'));
  assert.notEqual(id, orderId('user-two', 'request-one'));
});

test('missing or malformed Firebase tokens cannot access orders', async () => {
  await assert.rejects(authenticate(new Request('https://example.test/api/orders')), (error) => error.status === 401);
  await assert.rejects(authenticate(new Request('https://example.test/api/orders', { headers: { Authorization: 'Bearer invalid' } })), (error) => error.status === 401);
});
