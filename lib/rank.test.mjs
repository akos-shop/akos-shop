import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextRank, rankFor } from './rank.mjs';

test('rank thresholds match the shop tiers', () => {
  assert.equal(rankFor(0), 'Member');
  assert.equal(rankFor(4), 'Member');
  assert.equal(rankFor(5), 'Bronze');
  assert.equal(rankFor(10), 'Silver');
  assert.equal(rankFor(19), 'Silver');
  assert.equal(rankFor(20), 'Gold');
  assert.equal(rankFor(40), 'Platinum');
  assert.equal(rankFor(60), 'Diamond');
  assert.equal(rankFor(80), 'AKOS ULTIMATE');
  assert.equal(rankFor(200), 'AKOS ULTIMATE');
});

test('admin always shows ADMIN', () => {
  assert.equal(rankFor(0, true), 'ADMIN');
  assert.equal(rankFor(80, true), 'ADMIN');
});

test('next rank reports orders needed', () => {
  assert.deepEqual(nextRank(3), { name: 'Bronze', ordersNeeded: 2 });
  assert.deepEqual(nextRank(5), { name: 'Silver', ordersNeeded: 5 });
  assert.equal(nextRank(80), null);
});
