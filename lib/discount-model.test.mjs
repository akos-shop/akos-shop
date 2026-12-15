import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOffer, describeOffer, discountInput } from './discount-model.mjs';
import { OrderError } from './order-model.mjs';

const catalogue = [
  { id: 'a', name: 'Pencils', unit: 'bag', price: 75, stock: 10 },
  { id: 'b', name: 'Pepsi', unit: 'can', price: 75, stock: 2 },
];
const items = [
  { id: 'a', name: 'Pencils', unit: 'bag', price: 75, quantity: 2 },
  { id: 'b', name: 'Pepsi', unit: 'can', price: 75, quantity: 1 },
];

test('coupon input validates the customer, item and dates', () => {
  const coupon = discountInput({ type: 'coupon', uid: 'u1', productId: 'a', quantity: 2, days: 7 }, catalogue);
  assert.deepEqual(coupon, { type: 'coupon', uid: 'u1', productId: 'a', quantity: 2, days: 7 });
  assert.throws(() => discountInput({ type: 'coupon', uid: '', productId: 'a', quantity: 1, days: 7 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'coupon', uid: 'u1', productId: 'nope', quantity: 1, days: 7 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'coupon', uid: 'u1', productId: 'a', quantity: 0, days: 7 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'coupon', uid: 'u1', productId: 'a', quantity: 1, days: 0 }, catalogue), OrderError);
});

test('discount input validates percent and scope', () => {
  assert.deepEqual(discountInput({ type: 'discount', uid: 'u1', percent: 25, scope: 'basket', days: 3 }, catalogue),
    { type: 'discount', uid: 'u1', percent: 25, scope: 'basket', days: 3 });
  assert.equal(discountInput({ type: 'discount', uid: 'u1', percent: 50, scope: 'item', productId: 'a', days: 1 }, catalogue).productId, 'a');
  assert.throws(() => discountInput({ type: 'discount', uid: 'u1', percent: 0, scope: 'basket', days: 3 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'discount', uid: 'u1', percent: 150, scope: 'basket', days: 3 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'discount', uid: 'u1', percent: 10, scope: 'everything', days: 3 }, catalogue), OrderError);
  assert.throws(() => discountInput({ type: 'discount', uid: 'u1', percent: 10, scope: 'item', productId: 'nope', days: 3 }, catalogue), OrderError);
});

test('coupon adds the free item at zero price and respects stock', () => {
  const applied = applyOffer(items, { type: 'coupon', productId: 'b', quantity: 1 }, catalogue);
  assert.equal(applied.items.length, 3);
  const free = applied.items[2];
  assert.equal(free.price, 0);
  assert.equal(free.quantity, 1);
  assert.equal(applyOffer(items, { type: 'coupon', productId: 'b', quantity: 5 }, catalogue), null);
  assert.equal(applyOffer(items, { type: 'coupon', productId: 'ghost' }, catalogue), null);
});

test('basket and item discounts reduce the trusted total only', () => {
  assert.equal(applyOffer(items, { type: 'discount', percent: 20, scope: 'basket' }, catalogue).saving, 45);
  assert.equal(applyOffer(items, { type: 'discount', percent: 100, scope: 'basket' }, catalogue).saving, 225);
  assert.equal(applyOffer(items, { type: 'discount', percent: 50, scope: 'item', productId: 'a' }, catalogue).saving, 75);
  assert.equal(applyOffer(items, { type: 'discount', percent: 50, scope: 'item', productId: 'ghost' }, catalogue), null);
  assert.equal(applyOffer(items, { type: 'discount', percent: 50, scope: 'any' }, catalogue).saving, 75);
});

test('descriptions are readable', () => {
  assert.equal(describeOffer({ type: 'coupon', quantity: 2, name: 'Pencils' }), 'Free 2 × Pencils');
  assert.equal(describeOffer({ type: 'discount', percent: 10, scope: 'basket' }), '10% off whole basket');
});
