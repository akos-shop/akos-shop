import test from 'node:test';
import assert from 'node:assert/strict';
import { customerCancellation, ticketVersionFilter } from './order-model.mjs';

const order = { _id: 'AKOS-123456789ABC', uid: 'owner', paymentMethod: 'cash', paymentStatus: 'Cash due', collectionStatus: 'Not scheduled' };

test('only the ticket owner can cancel it', () => {
  assert.throws(() => customerCancellation(order, 'other-user', false), (error) => error.status === 404);
});

test('an unpaid cash reservation can be cancelled without deleting its ticket', () => {
  assert.deepEqual(customerCancellation(order, 'owner', false), { collectionStatus: 'Cancelled' });
});

test('an unpaid transfer requires an explicit answer about whether money was sent', () => {
  const bank = { ...order, paymentMethod: 'bank', paymentStatus: 'Awaiting transfer' };
  assert.throws(() => customerCancellation(bank, 'owner'));
  assert.deepEqual(customerCancellation(bank, 'owner', false), { collectionStatus: 'Cancelled' });
  assert.deepEqual(customerCancellation(bank, 'owner', true), { collectionStatus: 'Cancellation requested' });
});

test('paid orders request review without changing payment status or promising a refund', () => {
  assert.deepEqual(customerCancellation({ ...order, paymentStatus: 'Paid' }, 'owner', false), { collectionStatus: 'Cancellation requested' });
});

test('collected orders cannot be cancelled and cancelled/requested tickets are idempotent', () => {
  assert.throws(() => customerCancellation({ ...order, collectionStatus: 'Collected' }, 'owner', false), (error) => error.status === 409);
  for (const collectionStatus of ['Cancelled', 'Cancellation requested']) {
    assert.deepEqual(customerCancellation({ ...order, collectionStatus }, 'owner', false), { collectionStatus });
  }
});

test('atomic updates match the owner and the statuses that were checked', () => {
  assert.deepEqual(ticketVersionFilter(order), { _id: order._id, uid: 'owner', paymentStatus: 'Cash due', collectionStatus: 'Not scheduled' });
});
