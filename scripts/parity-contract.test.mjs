import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { EXCLUDED_TABLES, canonicalMappedValue, canonicalValue, digestMappedRows, digestRows, sanitizeImportValue, validateDisposablePostgresUrl } from './rehearse-postgres-parity.mjs';

const schemaFiles = [
  new URL('../apps/api/migrations/0000-baseline-schema.sql', import.meta.url),
  new URL('../apps/api/migrations/postgres/0000-application-schema.sql', import.meta.url),
];
const postgresMigrations = [
  new URL('../apps/api/migrations/postgres/0005-remove-invalid-version-uniqueness.sql', import.meta.url),
  new URL('../apps/api/migrations/postgres/0006-remove-invalid-ai-personas-fk.sql', import.meta.url),
];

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

test('empty JSON placeholders normalize to null and malformed JSON fails closed', () => {
  const column = { name: 'metadata_json', target: { dataType: 'jsonb' } };
  assert.equal(sanitizeImportValue('audit_log_events', column, '  '), null);
  assert.equal(sanitizeImportValue('audit_log_events', column, '{"ok":true}'), '{"ok":true}');
  assert.throws(() => sanitizeImportValue('audit_log_events', column, '{bad'), /Invalid JSON source value/);
});

test('mapped digest normalizes JSON, timestamp, identifier, and retired-column representations', () => {
  const columns = [
    { table: 'sample', name: 'metadata_json', dataType: 'longtext', target: { dataType: 'jsonb' } },
    { table: 'sample', name: 'created_at', dataType: 'datetime', target: { dataType: 'timestamp without time zone' } },
    { table: 'sample', name: 'legacy_id', dataType: 'int', target: { dataType: 'character varying' } },
    { table: 'forms', name: 'encrypted_recaptcha_secret', dataType: 'text', target: { dataType: 'text' } },
  ];
  const source = [{ metadata_json: '{"b":2,"a":1}', created_at: '2026-01-02 03:04:05.000', legacy_id: 4, encrypted_recaptcha_secret: 'redacted' }];
  const target = [{ metadata_json: { a: 1, b: 2 }, created_at: new Date('2026-01-02T03:04:05.000'), legacy_id: '4', encrypted_recaptcha_secret: null }];
  assert.equal(digestMappedRows(source, columns, 'source'), digestMappedRows(target, columns, 'target'));
  assert.equal(canonicalMappedValue('  ', columns[0]), null);
});

test('canonical digest is stable across key order and binary values', () => {
  assert.deepEqual(canonicalValue({ b: 2, a: 1 }), { a: 1, b: 2 });
  const columns = ['id', 'payload'];
  const left = digestRows([{ id: 1, payload: Buffer.from('abc') }], columns);
  const right = digestRows([{ id: 1, payload: new Uint8Array([97, 98, 99]) }], columns);
  assert.equal(left, right);
});

test('version history schema does not require unique version numbers', () => {
  for (const schemaFile of schemaFiles) {
    const schema = fs.readFileSync(schemaFile, 'utf8');
    assert.doesNotMatch(schema, /art_piece_versions_piece_version_unique/u);
  }
});

test('form options_json parity digests the semantic value, not just row counts', () => {
  const columns = [{ table: 'form_fields', name: 'options_json', dataType: 'longtext', target: { dataType: 'jsonb' } }];
  const source = [{ options_json: '[{"value":"collaboration","label":"Collaboration"},{"value":"hiring","label":"Hiring"},{"value":"project_help","label":"Project help"},{"value":"strategy_help","label":"Strategy help"},{"value":"other","label":"Other"}]' }];
  const target = [{ options_json: [
    { value: 'collaboration', label: 'Collaboration' },
    { value: 'hiring', label: 'Hiring' },
    { value: 'project_help', label: 'Project help' },
    { value: 'strategy_help', label: 'Strategy help' },
    { value: 'other', label: 'Other' },
  ] }];
  assert.equal(digestMappedRows(source, columns, 'source'), digestMappedRows(target, columns, 'target'));
  const mismatched = [{ options_json: [{ value: 'collaboration', label: 'Collaboration' }] }];
  assert.notEqual(digestMappedRows(source, columns, 'source'), digestMappedRows(mismatched, columns, 'target'));
});

test('publish-conflict repair only removes the target-only version uniqueness constraint', () => {
  const migration = fs.readFileSync(postgresMigrations[0], 'utf8');
  assert.match(migration, /DROP CONSTRAINT IF EXISTS art_piece_versions_piece_version_unique/u);
  assert.doesNotMatch(migration, /DELETE\s+FROM|TRUNCATE|DROP\s+TABLE/u);
});

test('publish-conflict repair removes the target-only ai_personas foreign key without deleting data', () => {
  const migration = fs.readFileSync(postgresMigrations[1], 'utf8');
  assert.match(migration, /DROP CONSTRAINT IF EXISTS ai_personas_user_id_fkey/u);
  assert.doesNotMatch(migration, /DELETE\s+FROM|TRUNCATE|DROP\s+TABLE/u);
});
