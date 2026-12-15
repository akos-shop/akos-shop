import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newProduct, productInput, publicProduct, slugify } from './product-model.mjs';
import { orderItems, OrderError } from './order-model.mjs';

const valid = { name: 'Cola Bottles', unit: 'bag', price: 75, category: 'Sweets', stock: null, image: '', description: '', order: 6 };

test('valid product input is normalised', () => {
  const product = productInput({ ...valid, name: '  Cola Bottles  ', description: ' Fizzy cola bottles. ' });
  assert.equal(product.name, 'Cola Bottles');
  assert.equal(product.description, 'Fizzy cola bottles.');
  assert.equal(product.stock, null);
});

test('names, units and prices are constrained', () => {
  assert.throws(() => productInput({ ...valid, name: '' }), OrderError);
  assert.throws(() => productInput({ ...valid, name: 'x'.repeat(61) }), OrderError);
  assert.throws(() => productInput({ ...valid, unit: 'crate' }), OrderError);
  assert.throws(() => productInput({ ...valid, price: 0 }), OrderError);
  assert.throws(() => productInput({ ...valid, price: 75.5 }), OrderError);
  assert.throws(() => productInput({ ...valid, price: 10001 }), OrderError);
});

test('stock accepts blank or whole numbers only', () => {
  assert.equal(productInput({ ...valid, stock: '' }).stock, null);
  assert.equal(productInput({ ...valid, stock: 12 }).stock, 12);
  assert.equal(productInput({ ...valid, stock: 0 }).stock, 0);
  assert.throws(() => productInput({ ...valid, stock: -1 }), OrderError);
  assert.throws(() => productInput({ ...valid, stock: 2.5 }), OrderError);
});

test('images must come from the known set', () => {
  assert.equal(productInput({ ...valid, image: '/products/gummy-mix.webp' }).image, '/products/gummy-mix.webp');
  assert.throws(() => productInput({ ...valid, image: 'https://evil.example/x.webp' }), OrderError);
});

test('slugify produces valid ids', () => {
  assert.equal(slugify('Cola Bottles'), 'cola-bottles');
  assert.equal(slugify('Sour  Apple  Rings!'), 'sour-apple-rings');
  const product = newProduct({ ...valid, name: 'Mega Mix' });
  assert.equal(product._id, 'mega-mix');
  assert.equal(product.active, true);
  assert.throws(() => newProduct({ ...valid, id: 'Bad ID!' }), OrderError);
});

test('publicProduct normalises database and seed shapes', () => {
  assert.equal(publicProduct({ _id: 'abc', name: 'X', unit: 'bag', price: 50 }).id, 'abc');
  assert.equal(publicProduct({ id: 'abc', name: 'X', unit: 'bag', price: 50 }).id, 'abc');
  assert.equal(publicProduct({ _id: 'x', name: 'X', unit: 'bag', price: 50, active: false }).active, false);
});

test('orders reject sold-out and over-stock items', () => {
  const catalogue = [{ id: 'a', name: 'A', unit: 'bag', price: 75, stock: 0 }, { id: 'b', name: 'B', unit: 'bag', price: 75, stock: 2 }];
  assert.throws(() => orderItems({ a: 1 }, catalogue), /sold out/);
  assert.throws(() => orderItems({ b: 3 }, catalogue), /Only 2/);
  const items = orderItems({ b: 2 }, catalogue);
  assert.equal(items[0].quantity, 2);
});
