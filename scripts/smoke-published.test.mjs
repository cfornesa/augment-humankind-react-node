import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyPublishedSmoke } from './smoke-published.mjs';

const healthy = (overrides = {}) => [
  { path: '/', status: 200, parse: 'html', body: '<div id="root"></div>' },
  { path: '/health', status: 200, parse: 'json', body: { status: 'ok' } },
  { path: '/health/database', status: 200, parse: 'json', body: { status: 'ok', service: 'database' } },
  { path: '/api/site', status: 200, parse: 'json', body: { site: { title: 'Configured' } } },
  { path: '/api/navigation', status: 200, parse: 'json', body: { navigation: [{ id: 1 }] } },
  { path: '/api/pages', status: 200, parse: 'json', body: { pages: [{ id: 1 }] } },
].map((probe) => ({ ...probe, ...(overrides[probe.path] || {}) }));

test('classifies a healthy published response', () => {
  assert.deepEqual(classifyPublishedSmoke(healthy()), { ok: true, classifications: [], checks: [] });
});

test('distinguishes liveness and database connectivity failures', () => {
  assert.equal(classifyPublishedSmoke(healthy({ '/health': { status: 503 } })).classifications[0], 'liveness_failed');
  assert.equal(classifyPublishedSmoke(healthy({ '/health/database': { status: 503, body: { reason: 'connection_failed' } } })).classifications[0], 'database_connectivity_failed');
});

test('distinguishes empty content from route/schema failures', () => {
  assert.equal(classifyPublishedSmoke(healthy({ '/api/navigation': { body: { navigation: [] } } })).classifications[0], 'empty_content');
  assert.equal(classifyPublishedSmoke(healthy({ '/api/site': { body: { wrong: true } } })).classifications[0], 'route_schema_failed');
});
