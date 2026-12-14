import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadinessCheck } from './checkout-readiness.mjs';

test('checkout is unavailable when database connectivity fails', async () => {
  let failures = 0;
  const check = createReadinessCheck(async () => { throw new Error('unreachable'); }, () => failures++);
  assert.equal(await check(), false);
  assert.equal(failures, 1);
});

test('readiness shares simultaneous checks and retries after its cache expires', async () => {
  let time = 0;
  let calls = 0;
  let reachable = false;
  const check = createReadinessCheck(async () => { calls++; if (!reachable) throw new Error(); }, () => {}, () => time);
  assert.deepEqual(await Promise.all([check(), check()]), [false, false]);
  assert.equal(calls, 1);
  reachable = true;
  assert.equal(await check(), false);
  time = 30001;
  assert.equal(await check(), true);
  assert.equal(calls, 2);
});
