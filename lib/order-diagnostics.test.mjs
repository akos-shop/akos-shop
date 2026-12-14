import test from 'node:test';
import assert from 'node:assert/strict';
import { safeErrorDetails } from './order-diagnostics.mjs';

test('database diagnostics retain categories but never connection strings or identities', () => {
  const failure = {
    name: 'MongoServerSelectionError', message: 'mongodb://private-user:private-password@private-host',
    reason: { servers: new Map([['private-host', { error: { name: 'MongoNetworkError', message: 'customer@example.test', cause: { code: 'ETIMEDOUT' } } }]]) },
  };
  const result = safeErrorDetails(failure);
  assert.deepEqual(result.categories, ['MongoServerSelectionError', 'MongoNetworkError', 'ETIMEDOUT']);
  assert(!JSON.stringify(result).includes('private'));
  assert(!JSON.stringify(result).includes('customer'));
});

test('unknown messages, codes, stacks and names are not logged', () => {
  assert.deepEqual(safeErrorDetails({ name: 'private-user', code: 'private-password', message: 'private-host', stack: 'private-email' }), { categories: ['unclassified'] });
});

test('cyclic diagnostic causes terminate safely', () => {
  const error = { name: 'MongoServerSelectionError' };
  error.cause = error;
  assert.deepEqual(safeErrorDetails(error), { categories: ['MongoServerSelectionError'] });
});
