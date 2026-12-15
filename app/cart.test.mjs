import test from 'node:test';
import assert from 'node:assert/strict';
import { cartTotals, money, normaliseCart } from './products-data.mjs';

test('empty cart has no items or cost', () => {
  assert.deepEqual(cartTotals({}), { count: 0, pence: 0 });
});

test('mixed products total in integer pence', () => {
  const items = normaliseCart({ 'diet-pepsi': 2, 'blue-mix': 3 });
  assert.deepEqual(cartTotals(items), { count: 5, pence: 375 });
  assert.equal(money(cartTotals(items).pence), '£3.75');
});

test('removing a product removes it from totals', () => {
  assert.deepEqual(normaliseCart({ 'diet-pepsi': 0 }), {});
});

test('saved cart rejects unknown products and invalid quantities', () => {
  assert.deepEqual(normaliseCart({ fake: 2, 'diet-pepsi': -1, 'blue-mix': '2', 'fizzy-mix': 1.5 }), {});
  for (const value of [null, [], false, 'invalid']) assert.deepEqual(normaliseCart(value), {});
});

test('saved quantities are capped and valid carts survive JSON storage', () => {
  assert.deepEqual(normaliseCart({ 'diet-pepsi': 1000 }), { 'diet-pepsi': 99 });
  const items = { 'blue-mix': 4 };
  assert.deepEqual(normaliseCart(JSON.parse(JSON.stringify(items))), items);
});

test('quantities clamp to tracked stock and sold-out items drop out', () => {
  const list = [
    { id: 'tracked', stock: 2 },
    { id: 'untracked', stock: null },
    { id: 'gone', stock: 0 },
  ];
  assert.deepEqual(normaliseCart({ tracked: 5, untracked: 50, gone: 3 }, list), { tracked: 2, untracked: 50 });
});
