import assert from 'node:assert/strict';
import test from 'node:test';
import { EXCLUDED_TABLES, canonicalValue, digestRows, validateDisposablePostgresUrl } from './rehearse-postgres-parity.mjs';

test('parity target guard accepts only loopback disposable database names', () => {
  assert.equal(validateDisposablePostgresUrl('postgresql://user:pass@localhost:5432/augment_pg_harness_test').database, 'augment_pg_harness_test');
  assert.throws(() => validateDisposablePostgresUrl('postgresql://user:pass@example.com:5432/augment_pg_harness_test'), /loopback/);
  assert.throws(() => validateDisposablePostgresUrl('postgresql://user:pass@localhost:5432/production'), /named test/);
});

test('sensitive source tables are excluded without exposing rows', () => {
  for (const table of ['sessions', 'verification_tokens', 'accounts', 'platform_connections', 'user_ai_vendor_keys']) {
    assert.equal(EXCLUDED_TABLES.has(table), true);
  }
});

test('canonical digest is stable across key order and binary values', () => {
  assert.deepEqual(canonicalValue({ b: 2, a: 1 }), { a: 1, b: 2 });
  const columns = ['id', 'payload'];
  const left = digestRows([{ id: 1, payload: Buffer.from('abc') }], columns);
  const right = digestRows([{ id: 1, payload: new Uint8Array([97, 98, 99]) }], columns);
  assert.equal(left, right);
});
