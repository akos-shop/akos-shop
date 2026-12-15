import test from 'node:test';
import assert from 'node:assert/strict';
import { bankTransferStatus, refundPolicyVersion } from '../app/checkout-rules.mjs';
import { checkoutAgreement } from './order-model.mjs';

const agreement = { refundPolicyAccepted: refundPolicyVersion, collectionAccepted: true, requestedPayment: 'cash', paymentMethod: 'cash' };

test('refund and collection agreements are required for cash and bank orders', () => {
  assert.throws(() => checkoutAgreement({ ...agreement, refundPolicyAccepted: undefined }));
  assert.throws(() => checkoutAgreement({ ...agreement, refundPolicyAccepted: 'old' }));
  assert.throws(() => checkoutAgreement({ ...agreement, collectionAccepted: false }));
  assert.equal(checkoutAgreement(agreement).paymentMethod, 'cash');
});

test('bank transfer requires a known provider and explicit outgoing-transfer confirmation', () => {
  assert.equal(bankTransferStatus({ provider: 'lloyds', canSend: true }), 'eligible');
  assert.equal(bankTransferStatus({ provider: 'monzo', canSend: true }), 'eligible');
  assert.equal(bankTransferStatus({ provider: 'other', canSend: true }), 'eligible');
  assert.equal(bankTransferStatus({ provider: 'lloyds' }), 'needs-confirmation');
  assert.equal(bankTransferStatus({ provider: 'unknown', canSend: true }), 'unanswered');
  assert.equal(bankTransferStatus({ provider: 'rooster', canSend: true }), 'cash-only');
});

test('Monzo Under 16s needs enabled payment transfers as well as sending confirmation', () => {
  assert.equal(bankTransferStatus({ provider: 'monzo-under16', canSend: true }), 'needs-confirmation');
  assert.equal(bankTransferStatus({ provider: 'monzo-under16', canSend: true, monzoEnabled: false }), 'cash-only');
  assert.equal(bankTransferStatus({ provider: 'monzo-under16', canSend: true, monzoEnabled: true }), 'eligible');
});

test('the server rejects unsupported transfers and requires cash fallback acknowledgement', () => {
  const input = { ...agreement, requestedPayment: 'bank', paymentMethod: 'bank', bankDeclaration: { provider: 'rooster', canSend: true } };
  assert.throws(() => checkoutAgreement(input));
  assert.throws(() => checkoutAgreement({ ...input, paymentMethod: 'cash' }));
  assert.equal(checkoutAgreement({ ...input, paymentMethod: 'cash', cashFallbackAccepted: true }).paymentMethod, 'cash');
});

test('eligible declarations retain bank method; unknown or missing bank choices fail', () => {
  const input = { ...agreement, requestedPayment: 'bank', paymentMethod: 'bank', bankDeclaration: { provider: 'lloyds', canSend: true } };
  assert.equal(checkoutAgreement(input).paymentMethod, 'bank');
  assert.throws(() => checkoutAgreement({ ...input, bankDeclaration: null }));
  assert.throws(() => checkoutAgreement({ ...agreement, requestedPayment: 'card' }));
});
